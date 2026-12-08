import '@testing-library/jest-dom/extend-expect'
import { notifications } from '@mantine/notifications'
import { renderWithQueryClient, screen, userEvent, waitFor, within } from '../utils/tests'
import ProjectItem from '@/components/Project/ProjectItem'
import { ProjectRole } from '@/entities/Enrollment/Enrollment'
import ProjectInList, { RequestState } from '@/entities/Project/ProjectInList'

const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/projects',
  useSearchParams: () => new URLSearchParams(),
}))
jest.mock('@mantine/notifications', () => ({ notifications: { show: jest.fn() } }))
jest.mock('@react-pdf/renderer', () => ({ PDFDownloadLink: () => null }))
jest.mock('@/components/Project/ProjectPDF', () => () => null)
let mockCurrentUser: { id: number; isEmailVerified: boolean } | null = null
jest.mock('@/services/currentUser', () => ({
  CurrentUserQueryOptions: {
    currentUser: () => ({ queryKey: ['currentUser'], queryFn: () => mockCurrentUser }),
  },
}))

const department = (id: number, name: string) => ({
  id,
  name,
  facility: { id: 3, abbreviation: 'FRRo', institution: { id: 2, abbreviation: 'UTN' } },
})

const leaderEnrollment = {
  id: 1,
  role: ProjectRole.Leader,
  user: { id: 5, firstName: 'Camila', lastName: 'Villa' },
}

const project = (
  enrollments: ProjectInList['enrollments'],
  overrides: Partial<ProjectInList> = {}
) =>
  ({
    id: 1,
    name: 'Proyecto A',
    type: 'Formal',
    creationDate: '2024-03-15',
    isDown: false,
    userCount: 3,
    favoriteCount: 0,
    summary: null,
    researchDepartments: [],
    interests: [],
    enrollments,
    ...overrides,
  }) as unknown as ProjectInList

describe('ProjectItem', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCurrentUser = null
  })

  describe('AC1: content', () => {
    it('should show the name as a heading that links to the project', () => {
      renderWithQueryClient(<ProjectItem project={project([])} />)

      const heading = screen.getByRole('heading', { name: 'Proyecto A' })
      const link = within(heading).getByRole('link', { name: 'Proyecto A' })
      expect(link).toHaveAttribute('href', '/projects/1')
      expect(screen.getByTestId('project-card')).toContainElement(
        screen.getByTestId('project-card-title')
      )
      expect(screen.getByTestId('project-card-title')).toHaveTextContent('Proyecto A')
    })

    it('should show the type, the first department, the institution, the facility and the year in the meta line', () => {
      renderWithQueryClient(
        <ProjectItem
          project={project([], {
            researchDepartments: [
              department(4, 'Ingeniería en Sistemas'),
              department(5, 'Ingeniería Química'),
            ],
          } as Partial<ProjectInList>)}
        />
      )

      const meta = screen.getByTestId('project-card-meta')
      expect(within(meta).getByText('Formal')).toBeInTheDocument()
      expect(within(meta).getByText('Ingeniería en Sistemas +1')).toBeInTheDocument()
      expect(within(meta).getByText('UTN · FRRo')).toBeInTheDocument()
      expect(within(meta).getByText('desde 2024')).toBeInTheDocument()
      expect(within(meta).queryByText('Descontinuado')).toBeNull()
      // The department is plain text: its filter lives in the filter bar
      expect(within(meta).queryByRole('button')).toBeNull()
    })

    it('should show the first department alone when there is only one', () => {
      renderWithQueryClient(
        <ProjectItem
          project={project([], {
            researchDepartments: [department(4, 'Ingeniería en Sistemas')],
          } as Partial<ProjectInList>)}
        />
      )

      expect(
        within(screen.getByTestId('project-card-meta')).getByText('Ingeniería en Sistemas')
      ).toBeInTheDocument()
    })

    it('should mark a discontinued project', () => {
      renderWithQueryClient(
        <ProjectItem project={project([], { isDown: true, type: 'Informal' })} />
      )

      const meta = screen.getByTestId('project-card-meta')
      expect(within(meta).getByText('Informal')).toBeInTheDocument()
      expect(within(meta).getByText('Descontinuado')).toBeInTheDocument()
    })

    it('should show the summary when there is one, and nothing when it is null', () => {
      const { unmount } = renderWithQueryClient(
        <ProjectItem project={project([], { summary: 'Modelos de clasificación.' })} />
      )
      expect(screen.getByTestId('project-card-summary')).toHaveTextContent(
        'Modelos de clasificación.'
      )
      unmount()

      renderWithQueryClient(<ProjectItem project={project([])} />)
      expect(screen.queryByTestId('project-card-summary')).toBeNull()
    })
  })

  describe('AC2: leader', () => {
    it('should show the leader with initials, even if an admin comes first', () => {
      renderWithQueryClient(
        <ProjectItem
          project={project([
            {
              id: 2,
              role: ProjectRole.Admin,
              user: { id: 6, firstName: 'Ana', lastName: 'Admin' },
            },
            leaderEnrollment,
          ] as ProjectInList['enrollments'])}
        />
      )

      const leader = screen.getByTestId('project-card-leader')
      expect(leader).toHaveTextContent('Líder Camila Villa · +2')
      expect(screen.getByText('CV')).toBeInTheDocument()
    })

    it('should show only the leader when they are the only member', () => {
      renderWithQueryClient(
        <ProjectItem
          project={project([leaderEnrollment] as ProjectInList['enrollments'], { userCount: 1 })}
        />
      )

      expect(screen.getByTestId('project-card-leader')).toHaveTextContent(/^Líder Camila Villa$/)
    })

    it('should show the member count when there is no leader', () => {
      const { unmount } = renderWithQueryClient(<ProjectItem project={project([])} />)
      expect(screen.queryByTestId('project-card-leader')).toBeNull()
      expect(screen.getByTestId('project-card-members')).toHaveTextContent(/^3 personas$/)
      unmount()

      renderWithQueryClient(<ProjectItem project={project([], { userCount: 1 })} />)
      expect(screen.getByTestId('project-card-members')).toHaveTextContent(/^1 persona$/)
    })
  })

  describe('AC3: join', () => {
    it('should say "Eres líder" to the leader', async () => {
      mockCurrentUser = { id: 5, isEmailVerified: true }
      renderWithQueryClient(
        <ProjectItem
          project={project([leaderEnrollment] as ProjectInList['enrollments'], {
            requestState: RequestState.Accepted,
          })}
        />
      )

      // Once the current user loads
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Ver opciones de inscripción' })
        ).toHaveTextContent('Eres líder')
      )
    })

    it('should say "Eres miembro" to another member', async () => {
      mockCurrentUser = { id: 8, isEmailVerified: true }
      renderWithQueryClient(
        <ProjectItem
          project={project([leaderEnrollment] as ProjectInList['enrollments'], {
            requestState: RequestState.Accepted,
          })}
        />
      )

      // Let the current user query resolve
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(screen.getByRole('button', { name: 'Ver opciones de inscripción' })).toHaveTextContent(
        'Eres miembro'
      )
    })
  })

  describe('AC4: favorite', () => {
    it('should be one button with the count, pressed when it is a favorite', () => {
      const { unmount } = renderWithQueryClient(
        <ProjectItem project={project([], { favoriteCount: 4, isFavorite: true })} />
      )
      const favorite = screen.getByRole('button', { name: 'Guardar en marcadores' })
      expect(favorite).toHaveTextContent('4')
      expect(favorite).toHaveAttribute('aria-pressed', 'true')
      unmount()

      renderWithQueryClient(<ProjectItem project={project([], { isFavorite: false })} />)
      expect(screen.getByRole('button', { name: 'Guardar en marcadores' })).toHaveAttribute(
        'aria-pressed',
        'false'
      )
    })

    it('should ask a user who is not logged in to log in', async () => {
      renderWithQueryClient(<ProjectItem project={project([])} />)
      // Let the current user query resolve
      await new Promise((resolve) => setTimeout(resolve, 0))

      await userEvent.click(screen.getByRole('button', { name: 'Guardar en marcadores' }))

      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Debes iniciar sesión para guardar proyectos' })
      )
    })
  })

  describe('AC5: requests', () => {
    it.each([
      [1, '1 solicitud'],
      [3, '3 solicitudes'],
    ])(
      'should show %i pending requests as "%s", opening the Solicitudes tab',
      async (count, text) => {
        renderWithQueryClient(
          <ProjectItem project={project([], { requestEnrollmentCount: count })} />
        )

        const requests = screen.getByRole('button', { name: 'Solicitudes de inscripción' })
        expect(requests).toHaveTextContent(text)

        await userEvent.click(requests)
        expect(mockPush).toHaveBeenCalledTimes(1)
        expect(mockPush).toHaveBeenCalledWith('/projects/1?activeTab=requests')
      }
    )

    it('should show no requests pill when there are none', () => {
      renderWithQueryClient(<ProjectItem project={project([], { requestEnrollmentCount: 0 })} />)

      expect(screen.queryByRole('button', { name: 'Solicitudes de inscripción' })).toBeNull()
    })
  })

  describe('AC6: links', () => {
    it('should filter by an interest when clicking its tag, without opening the project', async () => {
      renderWithQueryClient(
        <ProjectItem project={project([], { interests: [{ id: 7, name: 'Robótica' }] })} />
      )

      await userEvent.click(screen.getByRole('button', { name: 'Robótica' }))

      expect(mockPush).toHaveBeenCalledTimes(1)
      expect(mockPush).toHaveBeenCalledWith('/projects?interest=7')
    })

    it('should not open the project when clicking the card itself', async () => {
      renderWithQueryClient(<ProjectItem project={project([])} />)

      await userEvent.click(screen.getByTestId('project-card'))

      expect(mockPush).not.toHaveBeenCalled()
    })
  })
})
