import '@testing-library/jest-dom/extend-expect'
import { screen, userEvent, waitFor, within } from '../utils/tests'
import { mockAdminApi, mockedAxios, renderAdminPage } from '../utils/tests/adminPage'
import Page from 'src/app/facilities/page'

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
const items = [
  {
    id: 1,
    name: 'Regional Rosario',
    abbreviation: 'FRRO',
    web: 'https://rosario.edu',
    institution,
  },
  { id: 2, name: 'Regional Córdoba', abbreviation: 'FRC', web: 'https://cordoba.edu', institution },
]

const row = (index: number) => screen.getAllByTestId('admin-table-row')[index]
const cell = (index: number, column: string) =>
  within(row(index)).getByTestId(`admin-table-cell-${column}`)

describe('Facilities admin page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockAdminApi('facilities', items, { systemRole: 'admin' })
  })

  it('shows the rows with Spanish headers and the nested values', async () => {
    renderAdminPage(<Page />)
    await screen.findAllByTestId('admin-table-row')
    for (const header of ['Acciones', 'Nombre', 'Abreviatura', 'Web', 'Institución']) {
      expect(screen.getByRole('columnheader', { name: new RegExp(header) })).toBeInTheDocument()
    }
    expect(cell(0, 'name')).toHaveTextContent('Regional Rosario')
    expect(cell(1, 'abbreviation')).toHaveTextContent('FRC')
    expect(cell(0, 'institution-name')).toHaveTextContent('Universidad Tecnológica')
  })

  it('denies access to non-admin users', async () => {
    mockAdminApi('facilities', items, { systemRole: 'user' })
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
      await screen.findByText(/¿Está seguro que desea eliminar la regional Regional Córdoba\?/)
    ).toBeInTheDocument()
    expect(mockedAxios.delete).not.toHaveBeenCalled()
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' })
    )
    await waitFor(() => expect(mockedAxios.delete).toHaveBeenCalledTimes(1))
    expect(mockedAxios.delete.mock.calls[0][0]).toMatch(/\/facilities\/2$/)
  })

  it('opens the edit form with the row data, saves and closes it', async () => {
    renderAdminPage(<Page />)
    await screen.findAllByTestId('admin-table-row')
    await userEvent.click(within(row(0)).getByLabelText('Editar'))
    expect(await screen.findByText('Editar Regional')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveValue('Regional Rosario')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }))
    await waitFor(() => expect(mockedAxios.put).toHaveBeenCalledTimes(1))
    expect(mockedAxios.put.mock.calls[0][0]).toMatch(/\/facilities\/1$/)
    await waitFor(() => expect(screen.queryByText('Editar Regional')).toBeNull())
  })

  it('closes the edit form with Cancelar without saving', async () => {
    renderAdminPage(<Page />)
    await screen.findAllByTestId('admin-table-row')
    await userEvent.click(within(row(0)).getByLabelText('Editar'))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByText('Editar Regional')).toBeNull())
    expect(mockedAxios.put).not.toHaveBeenCalled()
  })
})
