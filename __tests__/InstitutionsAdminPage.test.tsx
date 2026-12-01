import '@testing-library/jest-dom/extend-expect'
import axios from 'axios'
import { screen, userEvent, waitFor, within } from '../utils/tests'
import { mockAdminApi, mockedAxios, renderAdminPage } from '../utils/tests/adminPage'
import InstitutionAdminPage from 'src/app/institutions/page'

const push = jest.fn()
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
jest.mock('axios', () => {
  const actual = jest.requireActual('axios')
  return {
    __esModule: true,
    ...actual,
    default: {
      isAxiosError: actual.isAxiosError,
      get: jest.fn(),
      delete: jest.fn(),
      put: jest.fn(),
      post: jest.fn(),
    },
  }
})

const institutions = [
  { id: 1, name: 'Universidad Uno', abbreviation: 'UU', web: 'https://uno.edu' },
  { id: 2, name: 'Universidad Dos', abbreviation: 'UD', web: 'https://dos.edu' },
]

const cell = (row: number, column: string) =>
  within(screen.getAllByTestId('admin-table-row')[row]).getByTestId(`admin-table-cell-${column}`)

describe('Institutions admin page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockAdminApi('/institutions', institutions, { systemRole: 'admin' })
  })

  it('shows the institutions with Spanish headers', async () => {
    renderAdminPage(<InstitutionAdminPage />)
    await screen.findAllByTestId('admin-table-row')
    for (const header of ['Acciones', 'Nombre', 'Abreviatura', 'Web']) {
      expect(screen.getByRole('columnheader', { name: new RegExp(header) })).toBeInTheDocument()
    }
    expect(cell(0, 'name')).toHaveTextContent('Universidad Uno')
    expect(cell(0, 'abbreviation')).toHaveTextContent('UU')
    expect(cell(1, 'web')).toHaveTextContent('https://dos.edu')
  })

  it('tells visitors without a session to log in', async () => {
    mockAdminApi('/institutions', institutions, { status: 401 })
    renderAdminPage(<InstitutionAdminPage />)
    expect(
      await screen.findByText('Debes estar autenticado para acceder a esta página')
    ).toBeInTheDocument()
    await userEvent.click(screen.getByText('Ir a la página de inicio de sesión'))
    expect(push).toHaveBeenCalledWith('/account/login')
  })

  it('denies access to non-admin users', async () => {
    mockAdminApi('/institutions', institutions, { systemRole: 'user' })
    renderAdminPage(<InstitutionAdminPage />)
    expect(
      await screen.findByText('No tiene permisos para acceder a esta página')
    ).toBeInTheDocument()
    expect(screen.queryByTestId('admin-table')).toBeNull()
  })

  it('asks for confirmation and deletes the row by id', async () => {
    renderAdminPage(<InstitutionAdminPage />)
    await screen.findAllByTestId('admin-table-row')
    await userEvent.click(
      within(screen.getAllByTestId('admin-table-row')[1]).getByLabelText('Eliminar')
    )
    expect(
      await screen.findByText(/¿Está seguro que desea eliminar la institución Universidad Dos\?/)
    ).toBeInTheDocument()
    expect(mockedAxios.delete).not.toHaveBeenCalled()
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' })
    )
    await waitFor(() => expect(mockedAxios.delete).toHaveBeenCalledTimes(1))
    expect(mockedAxios.delete.mock.calls[0][0]).toMatch(/\/institutions\/2$/)
    expect(await screen.findByText('Institución eliminada')).toBeInTheDocument()
  })

  it('opens the edit form with the row data, saves and closes it', async () => {
    renderAdminPage(<InstitutionAdminPage />)
    await screen.findAllByTestId('admin-table-row')
    await userEvent.click(
      within(screen.getAllByTestId('admin-table-row')[0]).getByLabelText('Editar')
    )
    expect(await screen.findByText('Editar Institución')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveValue('Universidad Uno')
    expect(screen.getByLabelText('Abreviatura')).toHaveValue('UU')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }))
    await waitFor(() => expect(mockedAxios.put).toHaveBeenCalledTimes(1))
    expect(mockedAxios.put.mock.calls[0][0]).toMatch(/\/institutions\/1$/)
    await waitFor(() => expect(screen.queryByText('Editar Institución')).toBeNull())
  })

  it('closes the edit form with Cancelar without saving', async () => {
    renderAdminPage(<InstitutionAdminPage />)
    await screen.findAllByTestId('admin-table-row')
    await userEvent.click(
      within(screen.getAllByTestId('admin-table-row')[0]).getByLabelText('Editar')
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByText('Editar Institución')).toBeNull())
    expect(mockedAxios.put).not.toHaveBeenCalled()
  })

  it('creates an institution and closes the form', async () => {
    renderAdminPage(<InstitutionAdminPage />)
    await screen.findAllByTestId('admin-table-row')
    await userEvent.click(screen.getByRole('button', { name: 'Crear Nueva Institución' }))
    await userEvent.type(await screen.findByLabelText('Nombre'), 'Nueva')
    await userEvent.type(screen.getByLabelText('Abreviatura'), 'NV')
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Crear' }))
    await waitFor(() => expect(mockedAxios.post).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.queryByText('Crear Institución')).toBeNull())
  })
})
