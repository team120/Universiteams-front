import '@testing-library/jest-dom/extend-expect'
import React from 'react'
import { focusManager } from '@tanstack/react-query'
import { act, renderWithQueryClient, screen, userEvent, waitFor, within } from '../utils/tests'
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
// The link is an <a> that passes its other props through, like the real one
jest.mock('@react-pdf/renderer', () => ({
  PDFDownloadLink: ({
    children,
    document: _document,
    fileName,
    ...rest
  }: {
    children: React.ReactNode | ((state: { loading: boolean }) => React.ReactNode)
    document: unknown
    fileName: string
  }) => (
    <a download={fileName} {...rest}>
      {typeof children === 'function' ? children({ loading: false }) : children}
    </a>
  ),
}))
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
    deleteProject: jest.fn(),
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
    // One in the header's actions and one in the feed's notice
    expect(screen.getAllByRole('button', { name: 'Solicitar inscripción' })).toHaveLength(2)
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
    // Only the year stays in the header's meta line ("desde 2020")
    expect(within(header).queryByText(/16 de marzo/)).toBeNull()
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
      expect(
        within(screen.getByRole('note')).getByRole('button', { name: 'Solicitar inscripción' })
      ).toBeInTheDocument()
    })

    it('AC8: should not offer the request to a non-member whose request is pending', async () => {
      mockedProjects.getProject.mockResolvedValue(
        fullProject({ requestState: RequestState.Pending })
      )

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(
        await screen.findByText('Solo los miembros pueden publicar y comentar.')
      ).toBeInTheDocument()
      expect(
        within(screen.getByRole('note')).queryByRole('button', { name: 'Solicitar inscripción' })
      ).toBeNull()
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

describe('ProjectDetails editorial page', () => {
  const utn = { id: 1, name: 'Universidad Tecnológica Nacional', abbreviation: 'UTN' }
  const frro = { id: 2, name: 'Facultad Regional Rosario', abbreviation: 'FRRo', institution: utn }
  const sistemas = { id: 3, name: 'Sistemas', abbreviation: 'ISI', facility: frro }
  const leaderEnrollment = (userId: number) => ({
    id: 1,
    role: 'Leader',
    user: {
      id: userId,
      firstName: 'Camila',
      lastName: 'Villa',
      interests: [],
      userAffiliations: [{ researchDepartment: sistemas }],
    },
  })
  const editorialProject = (overrides: Record<string, unknown> = {}) =>
    ({
      ...project(null),
      name: 'Robots que aprenden',
      type: 'Formal',
      language: 'spanish',
      creationDate: '2020-03-16',
      description: '<p>Un proyecto sobre robots.</p>',
      userCount: 3,
      favoriteCount: 4,
      isDown: false,
      researchDepartments: [sistemas],
      interests: [{ id: 7, name: 'Robótica' }],
      ...overrides,
    }) as unknown as Project
  const axiosError = (status: number) =>
    Object.assign(new Error(`Request failed with status code ${status}`), {
      isAxiosError: true,
      response: { status, data: {} },
    })

  beforeEach(() => {
    jest.clearAllMocks()
    mockedProjects.getEnrollmentRequests.mockResolvedValue({
      enrollmentRequests: [],
      requestEnrollmentCount: 0,
    })
  })

  describe('AC1: header', () => {
    it('should show the breadcrumb, with "Proyectos" linking to the list', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      const header = await screen.findByTestId('project-detail-header')
      const breadcrumb = within(header).getByRole('navigation', { name: 'Ruta' })
      expect(within(breadcrumb).getByRole('link', { name: 'Proyectos' })).toHaveAttribute(
        'href',
        '/projects'
      )
      expect(breadcrumb).toHaveTextContent('UTN · FRRo')
    })

    it('should show the name as the h1 and the meta line', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      const header = await screen.findByTestId('project-detail-header')
      expect(
        within(header).getByRole('heading', { level: 1, name: 'Robots que aprenden' })
      ).toBeInTheDocument()
      const meta = within(header).getByTestId('project-detail-meta')
      expect(within(meta).getByText('Formal')).toBeInTheDocument()
      expect(within(meta).getByText('Sistemas')).toBeInTheDocument()
      expect(
        within(meta).getByText('Universidad Tecnológica Nacional · Facultad Regional Rosario')
      ).toBeInTheDocument()
      expect(within(meta).getByText('3 miembros')).toBeInTheDocument()
      expect(within(meta).getByText('desde 2020')).toBeInTheDocument()
      expect(within(meta).queryByText('Descontinuado')).toBeNull()
      // The department is plain text, no longer a filter button
      expect(within(header).queryByRole('button', { name: /Sistemas/ })).toBeNull()
    })

    it('should mark a discontinued project and count a single member in the singular', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject({ isDown: true, userCount: 1 }))

      renderWithQueryClient(<ProjectDetails id={1} />)

      const meta = await screen.findByTestId('project-detail-meta')
      expect(within(meta).getByText('Descontinuado')).toBeInTheDocument()
      expect(within(meta).getByText('1 miembro')).toBeInTheDocument()
    })

    it('should link each interest to the list filtered by it', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      const header = await screen.findByTestId('project-detail-header')
      expect(within(header).getByRole('link', { name: 'Robótica' })).toHaveAttribute(
        'href',
        '/projects?interest=7'
      )
    })
  })

  describe('AC2: actions', () => {
    it('should show the join control, the favorite with its count and the PDF export', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject({ isFavorite: true }))

      renderWithQueryClient(<ProjectDetails id={1} />)

      const actions = await screen.findByTestId('project-detail-actions')
      expect(within(actions).getByRole('button', { name: 'Solicitar inscripción' })).toBeVisible()
      const favorite = within(actions).getByRole('button', { name: 'Guardar en marcadores' })
      expect(favorite).toHaveTextContent('4')
      expect(favorite).toHaveAttribute('aria-pressed', 'true')
      const pdf = within(actions).getByRole('button', { name: 'Exportar a PDF' })
      expect(pdf).toHaveTextContent('Exportar PDF')
      expect(pdf).toHaveAttribute('download', expect.stringMatching(/\.pdf$/))
      expect(within(actions).queryByRole('button', { name: 'Editar' })).toBeNull()
      expect(within(actions).queryByRole('button', { name: 'Eliminar' })).toBeNull()
    })

    it('should export the PDF from a single control, the download link itself', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      const actions = await screen.findByTestId('project-detail-actions')
      const pdf = within(actions).getByRole('button', { name: 'Exportar a PDF' })
      expect(pdf.tagName).toBe('A')
      // No button inside the link: one control, one tab stop
      expect(pdf.querySelector('button, [role="button"]')).toBeNull()
      expect(pdf).toHaveAttribute('tabindex', '0')

      // Space works on it like on a button
      const onClick = jest.fn((event: Event) => event.preventDefault())
      pdf.addEventListener('click', onClick)
      pdf.focus()
      await userEvent.keyboard(' ')
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('should show leaders and admins "Editar" and "Eliminar" as buttons with text', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject({ requestEnrollmentCount: 0 }))

      renderWithQueryClient(<ProjectDetails id={1} />)

      const actions = await screen.findByTestId('project-detail-actions')
      expect(within(actions).getByRole('button', { name: 'Editar' })).toHaveTextContent('Editar')
      expect(within(actions).getByRole('button', { name: 'Eliminar' })).toHaveTextContent(
        'Eliminar'
      )
    })
  })

  describe('AC3: delete dialog', () => {
    const openDialog = async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject({ requestEnrollmentCount: 0 }))
      renderWithQueryClient(<ProjectDetails id={1} />)
      const actions = await screen.findByTestId('project-detail-actions')
      await userEvent.click(within(actions).getByRole('button', { name: 'Eliminar' }))
      return screen.findByRole('dialog', { name: 'Eliminar proyecto' })
    }

    it('should ask for confirmation with the project name', async () => {
      const dialog = await openDialog()

      expect(
        within(dialog).getByText(
          "El proyecto 'Robots que aprenden' será eliminado permanentemente, con sus publicaciones y comentarios."
        )
      ).toBeInTheDocument()
      expect(within(dialog).getByText('¿Estás seguro?')).toBeInTheDocument()
    })

    it('should close on "Cancelar" without deleting', async () => {
      const dialog = await openDialog()

      await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(mockedProjects.deleteProject).not.toHaveBeenCalled()
    })

    it('should close on Escape without deleting', async () => {
      await openDialog()

      await userEvent.keyboard('{Escape}')

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(mockedProjects.deleteProject).not.toHaveBeenCalled()
    })

    it('should delete the project on "Eliminar"', async () => {
      mockedProjects.deleteProject.mockResolvedValue(undefined)
      const dialog = await openDialog()

      await userEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

      await waitFor(() => expect(mockedProjects.deleteProject).toHaveBeenCalledWith(1))
    })
  })

  describe('AC4: feed notice', () => {
    it('should show a non-member the notice as an info alert, with the request to join', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      const notice = await screen.findByRole('note')
      expect(notice).toHaveTextContent('Solo los miembros pueden publicar y comentar.')
      expect(within(notice).getByRole('button', { name: 'Solicitar inscripción' })).toBeVisible()
    })
  })

  describe('AC5: side column', () => {
    it('should add the department and the language to the facts', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      const facts = await screen.findByTestId('project-about-facts')
      expect(within(facts).getByTestId('project-about-fact-department')).toHaveTextContent(
        'DepartamentoSistemas'
      )
      expect(within(facts).getByTestId('project-about-fact-language')).toHaveTextContent(
        'IdiomaEspañol'
      )
    })

    it('should count the members and the requests in their tabs', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject({ requestEnrollmentCount: 2 }))

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(await screen.findByRole('tab', { name: 'Miembros 3' })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Solicitudes 2' })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Invitaciones' })).toBeInTheDocument()
    })

    it('should show a member row with the initials, the name, the role and the department', async () => {
      mockedProjects.getProject.mockResolvedValue(
        editorialProject({ enrollments: [leaderEnrollment(9)] })
      )

      renderWithQueryClient(<ProjectDetails id={1} />)

      const [member] = await screen.findAllByTestId('project-member')
      expect(within(member).getByText('CV')).toBeInTheDocument()
      expect(within(member).getByText('Camila Villa')).toBeInTheDocument()
      expect(within(member).getByText('Lider')).toBeInTheDocument()
      expect(within(member).getByText('Sistemas')).toBeInTheDocument()
      // The name is the row's only paragraph
      expect(within(member).getAllByRole('paragraph')).toHaveLength(1)
    })

    it('should show a request with its message and the buttons with text', async () => {
      mockedProjects.getProject.mockResolvedValue(editorialProject({ requestEnrollmentCount: 1 }))
      mockedProjects.getEnrollmentRequests.mockResolvedValue({
        enrollmentRequests: [
          {
            id: 5,
            requesterMessage: '<p>Me interesa la visión artificial.</p>',
            user: {
              id: 5,
              firstName: 'Marta',
              lastName: 'Gómez',
              interests: [],
              userAffiliations: [{ researchDepartment: sistemas }],
            },
          },
        ],
        requestEnrollmentCount: 1,
      } as never)
      mockActiveTab = ProjectDetailsTabs.Requests

      renderWithQueryClient(<ProjectDetails id={1} />)

      const [card] = await screen.findAllByTestId('enrollment-request-card')
      expect(within(card).getByText('Marta Gómez')).toBeInTheDocument()
      expect(within(card).getByText('Me interesa la visión artificial.')).toBeInTheDocument()
      expect(within(card).getByRole('button', { name: 'Rechazar solicitud' })).toHaveTextContent(
        'Rechazar'
      )
      expect(within(card).getByRole('button', { name: 'Aceptar solicitud' })).toHaveTextContent(
        'Aceptar'
      )
      // The requester's name stays the card's only paragraph
      expect(within(card).getAllByRole('paragraph')).toHaveLength(1)
    })
  })

  describe('AC6: narrow screen', () => {
    it('should count the members in their button', async () => {
      mockIsMobile = true
      mockedProjects.getProject.mockResolvedValue(editorialProject())

      renderWithQueryClient(<ProjectDetails id={1} />)

      expect(await screen.findByRole('button', { name: 'Miembros 3' })).toBeVisible()
    })
  })

  describe('AC7: states', () => {
    it('should show a skeleton of the header and two posts while loading', async () => {
      mockedProjects.getProject.mockReturnValue(new Promise(() => {}))

      renderWithQueryClient(<ProjectDetails id={1} />)

      const skeleton = await screen.findByTestId('project-detail-skeleton')
      expect(within(skeleton).getAllByTestId('post-skeleton')).toHaveLength(2)
    })

    it('should show the empty state when the project does not exist', async () => {
      mockedProjects.getProject.mockRejectedValue(axiosError(404))

      renderWithQueryClient(<ProjectDetails id={1} />)

      const empty = await screen.findByTestId('empty-state')
      expect(
        within(empty).getByRole('heading', { name: 'No se encontró el proyecto' })
      ).toBeInTheDocument()
      expect(empty).toHaveTextContent(
        'Puede que lo hayan eliminado o que el enlace esté incompleto.'
      )
      expect(within(empty).getByRole('link', { name: 'Ver proyectos' })).toHaveAttribute(
        'href',
        '/projects'
      )
    })

    it('should show the empty state when a refetch answers 404 after a load', async () => {
      mockedProjects.getProject.mockResolvedValueOnce(editorialProject())
      renderWithQueryClient(<ProjectDetails id={1} />)
      await screen.findByTestId('project-detail-header')

      // Someone else deleted it: the refetch on focus answers 404
      mockedProjects.getProject.mockRejectedValue(axiosError(404))
      act(() => {
        focusManager.setFocused(false)
        focusManager.setFocused(true)
      })

      expect(await screen.findByTestId('empty-state')).toBeInTheDocument()
      expect(screen.queryByTestId('project-detail-header')).toBeNull()
      focusManager.setFocused(undefined)
    })

    it('should show the error state with a retry on any other error', async () => {
      mockedProjects.getProject.mockRejectedValueOnce(axiosError(500))

      renderWithQueryClient(<ProjectDetails id={1} />)

      const error = await screen.findByTestId('error-state')
      expect(
        within(error).getByRole('heading', { name: 'No se pudo cargar el proyecto' })
      ).toBeInTheDocument()
      expect(error).toHaveTextContent('Revisa tu conexión y vuelve a intentarlo.')

      // While the retry is on its way, the page shows it's loading
      let resolveRetry: (value: Project) => void = () => {}
      mockedProjects.getProject.mockReturnValueOnce(
        new Promise<Project>((resolve) => {
          resolveRetry = resolve
        })
      )
      await userEvent.click(within(error).getByRole('button', { name: 'Reintentar' }))
      expect(await screen.findByTestId('project-detail-skeleton')).toBeInTheDocument()
      expect(screen.queryByTestId('error-state')).toBeNull()

      resolveRetry(editorialProject())

      expect(await screen.findByTestId('project-detail-header')).toBeInTheDocument()
    })
  })
})
