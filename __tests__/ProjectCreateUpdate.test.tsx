import '@testing-library/jest-dom/extend-expect'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, userEvent, waitFor } from '../utils/tests'
import ProjectCreateUpdate from '@/components/Project/ProjectCreateUpdate'
import { Projects, ProjectsQueryKey } from '@/services/projects'
import Project from '@/entities/Project/Project'
import { ProjectNewResponse } from '@/entities/Project/ProjectNew'

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }))
jest.mock('@mantine/notifications', () => ({ notifications: { show: jest.fn() } }))
jest.mock('@/components/Common/TextEditor/TextEditor', () =>
  require('../utils/tests/TextEditorMock')
)
jest.mock('@/services/currentUser', () => ({
  CurrentUserQueryOptions: {
    currentUser: () => ({
      queryKey: ['currentUser'],
      queryFn: async () => ({ id: 1, isEmailVerified: true }),
    }),
  },
}))
jest.mock('@/services/interests', () => ({
  InterestQueryKey: 'interests',
  Interests: { getInterests: jest.fn().mockResolvedValue([{ id: 1, name: 'Robótica' }]) },
}))
jest.mock('@/services/departments', () => ({
  DepartmentsQueryKey: 'departments',
  ResearchDepartmentRelations: { facility: 'facility', institution: 'institution' },
  ResearchDepartments: {
    getResearchDepartments: jest
      .fn()
      .mockResolvedValue([
        { id: 2, name: 'Electrónica', facility: { name: 'FRBA', institution: { name: 'UTN' } } },
      ]),
  },
}))
jest.mock('@/services/projects', () => ({
  ...jest.requireActual('@/services/projects'),
  Projects: { getProject: jest.fn(), newProject: jest.fn(), updateProject: jest.fn() },
}))
const mockedProjects = Projects as jest.Mocked<typeof Projects>

// The API sends date-only fields as 'YYYY-MM-DD' (date columns)
const savedProject = {
  id: 5,
  name: 'Proyecto guardado',
  type: 'Formal',
  language: 'es',
  description: '<p>Hola</p>',
  endDate: '2030-03-15',
  interests: [{ id: 1, name: 'Robótica' }],
  researchDepartments: [{ id: 2 }],
  requestEnrollmentCount: 0,
} as unknown as Project

const renderForm = (id?: number, project = savedProject) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  // The edit form reads its initial values on the first render, as it does after the details page
  queryClient.setQueryData([ProjectsQueryKey, 5], project)
  return render(
    <QueryClientProvider client={queryClient}>
      <ProjectCreateUpdate id={id} />
    </QueryClientProvider>
  )
}

describe('ProjectCreateUpdate endDate', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedProjects.getProject.mockResolvedValue(savedProject)
    mockedProjects.newProject.mockResolvedValue({ id: 5 } as ProjectNewResponse)
    mockedProjects.updateProject.mockResolvedValue({ id: 5 } as ProjectNewResponse)
  })

  it('should send the picked calendar day as YYYY-MM-DD when creating', async () => {
    renderForm()

    await userEvent.type(screen.getByRole('textbox', { name: /Nombre/ }), 'Proyecto nuevo')
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Fecha de finalización' }),
      'March 15, 2030'
    )
    await userEvent.tab()
    await userEvent.click(screen.getByRole('combobox', { name: /Intereses/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Robótica' }))
    await userEvent.click(screen.getByRole('combobox', { name: /Departamentos/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'UTN FRBA Electrónica' }))
    await userEvent.click(screen.getByRole('button', { name: 'Crear proyecto' }))

    await waitFor(() => expect(mockedProjects.newProject).toHaveBeenCalledTimes(1))
    // The tests run in UTC-3: a local-midnight ISO string would be '2030-03-15T03:00:00.000Z'
    expect(mockedProjects.newProject.mock.calls[0][0].endDate).toBe('2030-03-15')
  })

  it('should send no endDate when none was picked', async () => {
    renderForm()

    await userEvent.type(screen.getByRole('textbox', { name: /Nombre/ }), 'Proyecto nuevo')
    await userEvent.click(screen.getByRole('combobox', { name: /Intereses/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Robótica' }))
    await userEvent.click(screen.getByRole('combobox', { name: /Departamentos/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'UTN FRBA Electrónica' }))
    await userEvent.click(screen.getByRole('button', { name: 'Crear proyecto' }))

    await waitFor(() => expect(mockedProjects.newProject).toHaveBeenCalledTimes(1))
    expect(mockedProjects.newProject.mock.calls[0][0].endDate).toBeUndefined()
  })

  it.each(['2030-03-15', '2030-03-15T00:00:00.000Z'])(
    'should keep the saved endDate %s as its calendar day when editing without touching it',
    async (endDate) => {
      renderForm(5, { ...savedProject, endDate })

      await userEvent.click(await screen.findByRole('button', { name: 'Modificar proyecto' }))

      await waitFor(() => expect(mockedProjects.updateProject).toHaveBeenCalledTimes(1))
      expect(mockedProjects.updateProject.mock.calls[0][1].endDate).toBe('2030-03-15')
    }
  )

  it('should render a project whose optional fields are null without React warnings', () => {
    // The API sends null for a project without web, endDate or description
    const withoutOptionals = {
      ...savedProject,
      web: null,
      endDate: null,
      description: null,
    } as unknown as Project
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})

    renderForm(5, withoutOptionals)

    expect(screen.getByRole('textbox', { name: 'Web' })).toHaveValue('')
    expect(consoleError).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('should fill the form once the project loads when opened without a cache', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <ProjectCreateUpdate id={5} />
      </QueryClientProvider>
    )

    expect(screen.getByTestId('project-form-loader')).toBeInTheDocument()
    expect(await screen.findByRole('textbox', { name: /Nombre/ })).toHaveValue('Proyecto guardado')
  })

  it('should show an error and a way back when the project fails to load', async () => {
    mockedProjects.getProject.mockRejectedValue(new Error('Not found'))
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <ProjectCreateUpdate id={5} />
      </QueryClientProvider>
    )

    expect(await screen.findByText(/No se pudo cargar el proyecto/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver a Proyectos' })).toBeInTheDocument()
    expect(screen.queryByTestId('project-form-loader')).not.toBeInTheDocument()
  })
})
