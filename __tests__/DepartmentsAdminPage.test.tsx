import '@testing-library/jest-dom/extend-expect'
import { screen, userEvent, waitFor, within } from '../utils/tests'
import { mockAdminApi, mockedAxios, renderAdminPage } from '../utils/tests/adminPage'
import Page from 'src/app/departments/page'

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }))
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

const institution = { id: 7, name: 'Universidad Tecnológica', abbreviation: 'UT' }
const facility = { id: 3, name: 'Regional Rosario', abbreviation: 'FRRO', institution }
const items = [
  { id: 1, name: 'Ingeniería Civil', abbreviation: 'IC', web: 'https://ic.edu', facility },
  { id: 2, name: 'Ingeniería Química', abbreviation: 'IQ', web: 'https://iq.edu', facility },
]

const row = (index: number) => screen.getAllByTestId('admin-table-row')[index]
const cell = (index: number, column: string) =>
  within(row(index)).getByTestId(`admin-table-cell-${column}`)

describe('Departments admin page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockAdminApi('departments', items, { systemRole: 'admin' })
  })

  it('shows the rows with Spanish headers and the nested values', async () => {
    renderAdminPage(<Page />)
    await screen.findAllByTestId('admin-table-row')
    for (const header of ['Acciones', 'Nombre', 'Abreviatura', 'Web', 'Institución', 'Regional']) {
      expect(screen.getByRole('columnheader', { name: new RegExp(header) })).toBeInTheDocument()
    }
    expect(cell(0, 'name')).toHaveTextContent('Ingeniería Civil')
    expect(cell(1, 'abbreviation')).toHaveTextContent('IQ')
    expect(cell(0, 'facility-institution-name')).toHaveTextContent('Universidad Tecnológica')
    expect(cell(1, 'facility-name')).toHaveTextContent('Regional Rosario')
  })

  it('denies access to non-admin users', async () => {
    mockAdminApi('departments', items, { systemRole: 'user' })
    renderAdminPage(<Page />)
    expect(
      await screen.findByText('No tiene permisos para acceder a esta página')
    ).toBeInTheDocument()
    expect(screen.queryByTestId('admin-table')).toBeNull()
  })

  it('asks for confirmation and deletes the row by id', async () => {
    renderAdminPage(<Page />)
    await screen.findAllByTestId('admin-table-row')
    await userEvent.click(within(row(1)).getByLabelText('Eliminar'))
    expect(
      await screen.findByText('¿Está seguro que desea eliminar el departamento Ingeniería Química?')
    ).toBeInTheDocument()
    expect(mockedAxios.delete).not.toHaveBeenCalled()
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' })
    )
    await waitFor(() => expect(mockedAxios.delete).toHaveBeenCalledTimes(1))
    expect(mockedAxios.delete.mock.calls[0][0]).toMatch(/research-departments\/2$/)
  })

  it('opens the edit form with the row data, saves and closes it', async () => {
    renderAdminPage(<Page />)
    await screen.findAllByTestId('admin-table-row')
    await userEvent.click(within(row(0)).getByLabelText('Editar'))
    expect(await screen.findByText('Editar Departamento')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveValue('Ingeniería Civil')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }))
    await waitFor(() => expect(mockedAxios.put).toHaveBeenCalledTimes(1))
    expect(mockedAxios.put.mock.calls[0][0]).toMatch(/research-departments\/1$/)
    await waitFor(() => expect(screen.queryByText('Editar Departamento')).toBeNull())
  })

  it('closes the edit form with Cancelar without saving', async () => {
    renderAdminPage(<Page />)
    await screen.findAllByTestId('admin-table-row')
    await userEvent.click(within(row(0)).getByLabelText('Editar'))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByText('Editar Departamento')).toBeNull())
    expect(mockedAxios.put).not.toHaveBeenCalled()
  })
})
