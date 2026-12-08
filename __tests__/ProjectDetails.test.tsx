import '@testing-library/jest-dom/extend-expect'
import { renderWithQueryClient, screen, userEvent, within } from '../utils/tests'
import ProjectDetails, { ProjectDetailsTabs } from '@/components/Project/ProjectDetails'
import { EnrollmentInvitationList } from '@/components/Enrollment/Invitation/EnrollmentInvitationList'
import { Projects } from '@/services/projects'
import { Posts } from '@/services/posts'
import Project from '@/entities/Project/Project'
import { RequestState } from '@/entities/Project/ProjectInList'

let mockActiveTab: string | null = null
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/projects/1',
  useSearchParams: () => new URLSearchParams(mockActiveTab ? { activeTab: mockActiveTab } : {}),
}))
jest.mock('@react-pdf/renderer', () => ({ PDFDownloadLink: () => null }))
jest.mock('@/components/Project/ProjectPDF', () => () => null)
jest.mock('@/components/Enrollment/Invitation/EnrollmentInvitationList', () => ({
  EnrollmentInvitationList: jest.fn(() => <div data-testid="invitation-list-mock" />),
}))
// null is a visitor: GET /auth/me answers 401
let mockCurrentUser: { id: number; isEmailVerified: boolean } | null = {
  id: 2,
  isEmailVerified: true,
}
jest.mock('@/services/currentUser', () => ({
  ...jest.requireActual('@/services/currentUser'),
  CurrentUserQueryOptions: {
    currentUser: () => ({
      queryKey: ['currentUser'],
      queryFn: () => mockCurrentUser ?? Promise.reject(new Error('Unauthorized')),
      retry: false,
    }),
  },
}))
let mockIsMobile = false
const mockUseMediaQuery = jest.fn(() => mockIsMobile)
jest.mock('@mantine/hooks', () => ({
  ...jest.requireActual('@mantine/hooks'),
  useMediaQuery: (...args: unknown[]) => mockUseMediaQuery(...(args as [])),
}))
jest.mock('@/services/posts', () => ({
  ...jest.requireActual('@/services/posts'),
  Posts: { getPosts: jest.fn() },
}))
const mockedPosts = Posts as jest.Mocked<typeof Posts>
jest.mock('@/services/projects', () => ({
  ...jest.requireActual('@/services/projects'),
  Projects: {
    getProject: jest.fn(),
    getEnrollmentRequests: jest.fn(),
  },
}))
const mockedProjects = Projects as jest.Mocked<typeof Projects>

beforeEach(() => {
  mockedPosts.getPosts.mockResolvedValue({ posts: [], postCount: 0 })
})

afterEach(() => {
  mockActiveTab = null
  mockIsMobile = false
  mockCurrentUser = { id: 2, isEmailVerified: true }
})

// Only current admins and leaders get the request count
const project = (requestEnrollmentCount: number | null) =>
  ({
    id: 1,
    name: 'Proyecto A',
    type: 'Formal',
    creationDate: '2026-01-01',
    description: '',
    userCount: 1,
    favoriteCount: 0,
    researchDepartments: [],
    interests: [],
    enrollments: [],
    requestEnrollmentCount,
  }) as unknown as Project

describe('ProjectDetails invitations tab', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockActiveTab = null
    mockedProjects.getEnrollmentRequests.mockResolvedValue({
      enrollmentRequests: [],
      requestEnrollmentCount: 0,
    })
  })

  describe('when the current user is an admin', () => {
    beforeEach(() => {
      mockedProjects.getProject.mockResolvedValue(project(0))
    })

    it('should show the tab', async () => {
      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(await screen.findByRole('tab', { name: 'Invitaciones' })).toBeInTheDocument()
    })

    it('should mount the list for the project only when the tab is open', async () => {
      renderWithQueryClient(<ProjectDetails id={1} />)
      await screen.findByRole('tab', { name: 'Invitaciones' })
      expect(EnrollmentInvitationList).not.toHaveBeenCalled()

      mockActiveTab = ProjectDetailsTabs.Invitations
      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(await screen.findByTestId('invitation-list-mock')).toBeInTheDocument()
      expect(EnrollmentInvitationList).toHaveBeenCalledWith({ projectId: 1 }, undefined)
    })
  })

  describe('when the current user is not an admin', () => {
    it('should not show the tab or the list, even from a link to it', async () => {
      mockedProjects.getProject.mockResolvedValue(project(null))
      mockActiveTab = ProjectDetailsTabs.Invitations

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(await screen.findByRole('tab', { name: /Miembros/ })).toBeInTheDocument()
      expect(screen.queryByRole('tab', { name: 'Invitaciones' })).toBeNull()
      expect(EnrollmentInvitationList).not.toHaveBeenCalled()
    })

    it.each([ProjectDetailsTabs.Invitations, ProjectDetailsTabs.Requests])(
      'should show the members when a link opens the %s tab',
      async (tab) => {
        mockedProjects.getProject.mockResolvedValue(project(null))
        mockActiveTab = tab

        renderWithQueryClient(<ProjectDetails id={1} />)

        expect(await screen.findByRole('tab', { name: /Miembros/ })).toHaveAttribute(
          'aria-selected',
          'true'
        )
      }
    )
  })
})

describe('ProjectDetails test ids', () => {
  const department = (id: number, name: string) => ({
    id,
    name,
    facility: { id: 1, abbreviation: 'FRRo', institution: { id: 1, abbreviation: 'UTN' } },
  })
  const member = (id: number, firstName: string, role: string, departmentName: string) => ({
    id,
    role,
    user: {
      id,
      firstName,
      lastName: 'Test',
      interests: [{ id: 10 + id, name: `Interés de ${firstName}` }],
      userAffiliations: [{ researchDepartment: department(10 + id, departmentName) }],
    },
  })

  beforeEach(() => {
    jest.clearAllMocks()
    mockActiveTab = null
    mockedProjects.getProject.mockResolvedValue({
      ...project(null),
      researchDepartments: [department(1, 'Sistemas')],
      interests: [{ id: 1, name: 'Interés del proyecto' }],
      enrollments: [member(3, 'Ana', 'Leader', 'Civil'), member(4, 'Luis', 'Member', 'Química')],
    } as unknown as Project)
  })

  it("should scope the header to the project's own data", async () => {
    renderWithQueryClient(<ProjectDetails id={1} />)

    const header = await screen.findByTestId('project-detail-header')
    expect(within(header).getByText('Proyecto A')).toBeInTheDocument()
    expect(within(header).getByText(/Sistemas/)).toBeInTheDocument()
    expect(within(header).getByText('Interés del proyecto')).toBeInTheDocument()
    expect(within(header).queryByText(/Civil/)).toBeNull()
    expect(within(header).queryByText('Interés de Ana')).toBeNull()
  })

  it('should mark each member card with its own name and role', async () => {
    renderWithQueryClient(<ProjectDetails id={1} />)

    const members = await screen.findAllByTestId('project-member')
    expect(members).toHaveLength(2)
    expect(within(members[0]).getByText('Ana Test')).toBeInTheDocument()
    expect(within(members[0]).getByText('Lider')).toBeInTheDocument()
    expect(within(members[1]).getByText('Luis Test')).toBeInTheDocument()
    expect(within(members[1]).getByText('Miembro')).toBeInTheDocument()
  })

  it('should mark each join request card with its own requester and buttons', async () => {
    const request = (id: number, firstName: string) => ({
      id,
      requesterMessage: null,
      user: {
        id,
        firstName,
        lastName: 'Test',
        interests: [],
        userAffiliations: [],
      },
    })
    mockedProjects.getProject.mockResolvedValue(project(2))
    mockedProjects.getEnrollmentRequests.mockResolvedValue({
      enrollmentRequests: [request(5, 'Marta'), request(6, 'Pedro')],
      requestEnrollmentCount: 2,
    } as never)
    mockActiveTab = ProjectDetailsTabs.Requests

    renderWithQueryClient(<ProjectDetails id={1} />)

    const cards = await screen.findAllByTestId('enrollment-request-card')
    expect(cards).toHaveLength(2)
    expect(within(cards[0]).getByText('Marta Test')).toBeInTheDocument()
    expect(within(cards[0]).getByRole('button', { name: 'Aceptar solicitud' })).toBeInTheDocument()
    expect(within(cards[1]).getByText('Pedro Test')).toBeInTheDocument()
    expect(within(cards[1]).queryByText('Marta Test')).toBeNull()
    expect(within(cards[1]).getByRole('button', { name: 'Aceptar solicitud' })).toBeInTheDocument()
  })
})

describe('ProjectDetails layout', () => {
  const fullProject = (overrides: Partial<Project> = {}) =>
    ({
      ...project(null),
      creationDate: '2020-03-16',
      description: '<p>Un proyecto sobre robots.</p>',
      researchDepartments: [
        {
          id: 1,
          name: 'Sistemas',
          facility: { id: 1, abbreviation: 'FRRo', institution: { id: 1, abbreviation: 'UTN' } },
        },
      ],
      interests: [{ id: 1, name: 'Robótica' }],
      ...overrides,
    }) as unknown as Project

  beforeEach(() => {
    jest.clearAllMocks()
    mockActiveTab = null
    mockedProjects.getEnrollmentRequests.mockResolvedValue({
      enrollmentRequests: [],
      requestEnrollmentCount: 0,
    })
  })

  it('AC1: should show the header card with the title, type, departments, interests and actions', async () => {
    mockedProjects.getProject.mockResolvedValue(fullProject())

    renderWithQueryClient(<ProjectDetails id={1} />)

    const header = await screen.findByTestId('project-detail-header')
    expect(within(header).getByRole('heading', { level: 1, name: 'Proyecto A' })).toBeVisible()
    expect(within(header).getByText('Formal')).toBeInTheDocument()
    expect(within(header).getByText(/Sistemas/)).toBeInTheDocument()
    expect(within(header).getByText('Robótica')).toBeInTheDocument()
    expect(within(header).getByRole('button', { name: 'Solicitar inscripción' })).toBeVisible()
    expect(within(header).getByRole('button', { name: 'Guardar en marcadores' })).toBeVisible()
    expect(within(header).queryByRole('button', { name: 'Editar' })).toBeNull()
    expect(within(header).queryByRole('button', { name: 'Eliminar' })).toBeNull()
    // Only one request button, so the header's stays unique
    expect(screen.getAllByRole('button', { name: 'Solicitar inscripción' })).toHaveLength(1)
  })

  it.each([
    [2, 'Eres líder'],
    [5, 'Eres miembro'],
  ])('should tell user %i in words how they belong to the project', async (userId, text) => {
    mockCurrentUser = { id: userId, isEmailVerified: true }
    mockedProjects.getProject.mockResolvedValue(
      fullProject({
        requestState: RequestState.Accepted,
        enrollments: [
          {
            id: 1,
            role: 'Leader',
            user: {
              id: 2,
              firstName: 'Camila',
              lastName: 'Villa',
              interests: [],
              userAffiliations: [],
            },
          },
        ],
      } as unknown as Partial<Project>)
    )

    renderWithQueryClient(<ProjectDetails id={1} />)

    const header = await screen.findByTestId('project-detail-header')
    expect(
      within(header).getByRole('button', { name: 'Ver opciones de inscripción' })
    ).toHaveTextContent(text)
  })

  it('AC1: should show edit and delete in the header to leaders and admins', async () => {
    mockedProjects.getProject.mockResolvedValue(fullProject({ requestEnrollmentCount: 0 }))

    renderWithQueryClient(<ProjectDetails id={1} />)

    const header = await screen.findByTestId('project-detail-header')
    expect(within(header).getByRole('button', { name: 'Editar' })).toBeVisible()
    expect(within(header).getByRole('button', { name: 'Eliminar' })).toBeVisible()
  })

  it('AC1: should show the feed and the side column below the header', async () => {
    mockedProjects.getProject.mockResolvedValue(fullProject())

    renderWithQueryClient(<ProjectDetails id={1} />)

    const header = await screen.findByTestId('project-detail-header')
    const feed = screen.getByRole('heading', { level: 2, name: 'Publicaciones' })
    const about = screen.getByRole('heading', { level: 2, name: 'Acerca del proyecto' })
    const members = screen.getByRole('tab', { name: /Miembros/ })
    for (const element of [feed, about, members]) {
      expect(header.compareDocumentPosition(element)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
      expect(header).not.toContainElement(element)
    }
    // The about card comes before the members card
    expect(about.compareDocumentPosition(members)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('AC2: should move the creation date from the header to "Acerca del proyecto"', async () => {
    mockedProjects.getProject.mockResolvedValue(fullProject())

    renderWithQueryClient(<ProjectDetails id={1} />)

    const header = await screen.findByTestId('project-detail-header')
    expect(within(header).queryByText(/2020/)).toBeNull()
    expect(within(header).queryByText('Un proyecto sobre robots.')).toBeNull()

    expect(screen.getByText('Un proyecto sobre robots.')).toBeInTheDocument()
    const facts = screen.getByTestId('project-about-facts')
    expect(within(facts).getByText('Creado el')).toBeInTheDocument()
    expect(within(facts).getByText('16 de marzo de 2020')).toBeInTheDocument()
    expect(within(facts).queryByText('Finaliza el')).toBeNull()
    expect(within(facts).queryByText('Web')).toBeNull()
  })

  it('AC2: should show the end date and the web only when the project has them', async () => {
    mockedProjects.getProject.mockResolvedValue(
      fullProject({ endDate: '2027-12-31', web: 'https://robots.example.com' })
    )

    renderWithQueryClient(<ProjectDetails id={1} />)

    const facts = await screen.findByTestId('project-about-facts')
    expect(within(facts).getByText('Finaliza el')).toBeInTheDocument()
    expect(within(facts).getByText('31 de diciembre de 2027')).toBeInTheDocument()
    expect(within(facts).getByTestId('project-about-fact-created')).toHaveTextContent(
      'Creado el16 de marzo de 2020'
    )
    expect(within(facts).getByTestId('project-about-fact-end')).toHaveTextContent(
      'Finaliza el31 de diciembre de 2027'
    )
    expect(within(facts).getByTestId('project-about-fact-web')).toHaveTextContent(
      'Webhttps://robots.example.com'
    )
    expect(within(facts).getByText('Web')).toBeInTheDocument()
    expect(within(facts).getByRole('link', { name: 'https://robots.example.com' })).toHaveAttribute(
      'href',
      'https://robots.example.com/'
    )
  })

  it('AC2: should link a web without a scheme to https', async () => {
    mockedProjects.getProject.mockResolvedValue(
      fullProject({ web: 'www.universidadRobotica.com/projectos/20' })
    )

    renderWithQueryClient(<ProjectDetails id={1} />)

    const facts = await screen.findByTestId('project-about-facts')
    expect(
      within(facts).getByRole('link', { name: 'www.universidadRobotica.com/projectos/20' })
    ).toHaveAttribute('href', 'https://www.universidadrobotica.com/projectos/20')
  })

  it('AC2: should show a web that is not http or https as text, without a link', async () => {
    mockedProjects.getProject.mockResolvedValue(fullProject({ web: 'javascript:alert(1)' }))

    renderWithQueryClient(<ProjectDetails id={1} />)

    const facts = await screen.findByTestId('project-about-facts')
    expect(within(facts).getByText('javascript:alert(1)')).toBeInTheDocument()
    expect(within(facts).queryByRole('link')).toBeNull()
  })

  it('AC3: should keep the members, requests and invitations tabs for leaders and admins', async () => {
    mockedProjects.getProject.mockResolvedValue(fullProject({ requestEnrollmentCount: 2 }))

    renderWithQueryClient(<ProjectDetails id={1} />)

    expect(await screen.findByRole('tab', { name: /Miembros/ })).toBeVisible()
    expect(screen.getByRole('tab', { name: /Solicitudes/ })).toBeVisible()
    expect(screen.getByRole('tab', { name: 'Invitaciones' })).toBeVisible()
  })

  describe('on a narrow screen', () => {
    beforeEach(() => {
      mockIsMobile = true
    })

    it('AC4: should show the header, then the about and members buttons, then the feed', async () => {
      mockedProjects.getProject.mockResolvedValue(fullProject({ userCount: 3 }))

      renderWithQueryClient(<ProjectDetails id={1} />)

      const header = await screen.findByTestId('project-detail-header')
      const aboutButton = screen.getByRole('button', { name: 'Acerca del proyecto' })
      const membersButton = screen.getByRole('button', { name: /Miembros/ })
      const feed = screen.getByRole('heading', { level: 2, name: 'Publicaciones' })
      expect(membersButton).toHaveTextContent('3')
      expect(header.compareDocumentPosition(aboutButton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
      expect(aboutButton.compareDocumentPosition(membersButton)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING
      )
      expect(membersButton.compareDocumentPosition(feed)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)

      // The cards stay behind their buttons
      expect(screen.queryByTestId('project-about-facts')).toBeNull()
      expect(screen.queryByRole('tab', { name: /Miembros/ })).toBeNull()
    })

    it('AC4: should pick the layout on the first render, without a desktop frame', async () => {
      mockedProjects.getProject.mockResolvedValue(fullProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      await screen.findByTestId('project-detail-header')
      // Mantine reads the media query in an effect by default, one render too late
      expect(mockUseMediaQuery).toHaveBeenCalledWith(expect.any(String), undefined, {
        getInitialValueInEffect: false,
      })
    })

    it('AC4: should open "Acerca del proyecto" from its button', async () => {
      mockedProjects.getProject.mockResolvedValue(fullProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      await userEvent.click(await screen.findByRole('button', { name: 'Acerca del proyecto' }))

      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByTestId('project-about-facts')).toHaveTextContent(
        '16 de marzo de 2020'
      )
    })

    it('AC4: should open the members tabs from the "Miembros" button', async () => {
      mockedProjects.getProject.mockResolvedValue(fullProject({ requestEnrollmentCount: 0 }))

      renderWithQueryClient(<ProjectDetails id={1} />)

      await userEvent.click(await screen.findByRole('button', { name: /Miembros/ }))

      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByRole('tab', { name: /Miembros/ })).toBeInTheDocument()
      expect(within(dialog).getByRole('tab', { name: 'Invitaciones' })).toBeInTheDocument()
    })
  })

  describe('feed viewer', () => {
    const feedPost = (id: number, authorId: number) => ({
      id,
      body: `Publicación ${id}`,
      creationDate: '2026-11-20T15:00:00.000Z',
      author: { id: authorId, firstName: 'A', lastName: 'B', projectRole: null },
      commentCount: 0,
    })

    it('AC6: should show a member the delete button only on their own posts', async () => {
      mockCurrentUser = { id: 1, isEmailVerified: true }
      mockedPosts.getPosts.mockResolvedValue({
        posts: [feedPost(2, 2), feedPost(1, 1)],
        postCount: 2,
      })
      mockedProjects.getProject.mockResolvedValue(
        fullProject({ requestState: RequestState.Accepted, requestEnrollmentCount: undefined })
      )

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(await screen.findAllByTestId('post-card')).toHaveLength(2)
      expect(screen.getAllByTestId('post-card-delete')).toHaveLength(1)
    })

    it('AC7: should show the project leader the delete button on every post', async () => {
      mockCurrentUser = { id: 2, isEmailVerified: true }
      mockedPosts.getPosts.mockResolvedValue({
        posts: [feedPost(2, 1), feedPost(1, 1)],
        postCount: 2,
      })
      mockedProjects.getProject.mockResolvedValue(
        fullProject({ requestState: RequestState.Accepted, requestEnrollmentCount: 0 })
      )

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(await screen.findAllByTestId('post-card')).toHaveLength(2)
      expect(screen.getAllByTestId('post-card-delete')).toHaveLength(2)
    })

    it('AC7: should treat a user with an accepted enrollment as a member', async () => {
      mockedProjects.getProject.mockResolvedValue(
        fullProject({ requestState: RequestState.Accepted })
      )

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(await screen.findByTestId('post-list-empty')).toHaveTextContent(
        'Cuéntale al equipo en qué estás trabajando.'
      )
      expect(screen.queryByText('Solo los miembros pueden publicar y comentar.')).toBeNull()
    })

    it('AC8: should offer a logged-in non-member the request to join', async () => {
      mockedProjects.getProject.mockResolvedValue(fullProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(
        await screen.findByText('Solo los miembros pueden publicar y comentar.')
      ).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Unirme al proyecto' })).toBeInTheDocument()
    })

    it('AC8: should not offer the request to a non-member whose request is pending', async () => {
      mockedProjects.getProject.mockResolvedValue(
        fullProject({ requestState: RequestState.Pending })
      )

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(
        await screen.findByText('Solo los miembros pueden publicar y comentar.')
      ).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Unirme al proyecto' })).toBeNull()
    })

    it('AC8: should ask a visitor to log in', async () => {
      mockCurrentUser = null
      mockedProjects.getProject.mockResolvedValue(fullProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(
        await screen.findByText('Inicia sesión para unirte a este proyecto y participar.')
      ).toBeInTheDocument()
    })

    it('AC9: should keep the rest of the page working when the posts fail', async () => {
      mockedPosts.getPosts.mockRejectedValue(new Error('Network Error'))
      mockedProjects.getProject.mockResolvedValue(fullProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(await screen.findByText('No pudimos cargar las publicaciones.')).toBeInTheDocument()
      expect(screen.getByTestId('project-detail-header')).toBeInTheDocument()
      expect(screen.getByTestId('project-about-facts')).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /Miembros/ })).toBeInTheDocument()
    })
  })
})
