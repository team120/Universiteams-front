import '@testing-library/jest-dom/extend-expect'
import { ColumnDef } from '@tanstack/react-table'
import userEvent from '@testing-library/user-event'
import { act, render, screen, within } from '../utils/tests'
import AdminTable from '../components/Common/AdminTable/AdminTable'

interface Item {
  id: number
  name: string
}

const columns: ColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Nombre' }]

const items: Item[] = [
  { id: 1, name: 'Beta' },
  { id: 2, name: 'Alfa' },
  { id: 3, name: 'Gamma' },
]

const renderTable = (props: Partial<React.ComponentProps<typeof AdminTable<Item>>> = {}) => {
  const onDelete = jest.fn()
  const utils = render(
    <AdminTable<Item>
      columns={columns}
      data={items}
      getRowId={(row) => String(row.id)}
      createLabel="Crear Nuevo"
      renderCreateForm={(onClose) => <button onClick={onClose}>Cerrar creación</button>}
      renderEditForm={(row, onClose) => (
        <button onClick={onClose}>Cerrar edición de {row.name}</button>
      )}
      onDelete={onDelete}
      {...props}
    />
  )
  return { ...utils, onDelete }
}

const names = () =>
  screen
    .getAllByTestId('admin-table-row')
    .map((row) => within(row).getAllByRole('cell')[1].textContent)

describe('AdminTable', () => {
  it('renders one row per item', () => {
    renderTable()
    expect(names()).toEqual(['Beta', 'Alfa', 'Gamma'])
  })

  it('sorts by a column when its header is clicked', async () => {
    const user = userEvent.setup()
    renderTable()
    await user.click(screen.getByRole('button', { name: 'Nombre' }))
    expect(names()).toEqual(['Alfa', 'Beta', 'Gamma'])
    await user.click(screen.getByRole('button', { name: 'Nombre' }))
    expect(names()).toEqual(['Gamma', 'Beta', 'Alfa'])
  })

  it('filters rows with the search box', async () => {
    const user = userEvent.setup()
    renderTable()
    await user.type(screen.getByRole('textbox', { name: 'Buscar' }), 'alf')
    expect(names()).toEqual(['Alfa'])
  })

  it('shows an empty message without rows', () => {
    renderTable({ data: [] })
    expect(screen.getByText('No hay registros para mostrar')).toBeInTheDocument()
  })

  it('shows the error banner when loading fails', () => {
    renderTable({ isError: true })
    expect(screen.getByTestId('admin-table-error')).toHaveTextContent('Error al cargar los datos')
  })

  it('opens and closes the create form', async () => {
    const user = userEvent.setup()
    renderTable()
    await user.click(screen.getByRole('button', { name: 'Crear Nuevo' }))
    await user.click(await screen.findByRole('button', { name: 'Cerrar creación' }))
    expect(screen.queryByRole('button', { name: 'Cerrar creación' })).toBeNull()
  })

  it('opens the edit form for the clicked row', async () => {
    const user = userEvent.setup()
    renderTable()
    await user.click(within(screen.getAllByTestId('admin-table-row')[1]).getByLabelText('Editar'))
    expect(
      await screen.findByRole('button', { name: 'Cerrar edición de Alfa' })
    ).toBeInTheDocument()
  })

  it('calls onDelete with the clicked item', async () => {
    const user = userEvent.setup()
    const { onDelete } = renderTable()
    await user.click(within(screen.getAllByTestId('admin-table-row')[0]).getByLabelText('Eliminar'))
    expect(onDelete).toHaveBeenCalledWith(items[0])
  })

  it('paginates long lists', async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }))
    const user = userEvent.setup()
    renderTable({ data: many })
    expect(screen.getAllByTestId('admin-table-row')).toHaveLength(10)
    await user.click(screen.getByRole('button', { name: '2' }))
    expect(screen.getAllByTestId('admin-table-row')).toHaveLength(2)
  })

  it('gives each cell a data-testid from its column', () => {
    renderTable()
    const row = screen.getAllByTestId('admin-table-row')[0]
    expect(within(row).getByTestId('admin-table-cell-name')).toHaveTextContent('Beta')
    expect(within(row).getByTestId('admin-table-cell-actions')).toBeInTheDocument()
  })

  it('shows a thin progress bar while fetching, without blocking the table', () => {
    renderTable({ isFetching: true })
    expect(screen.getByTestId('admin-table-progress')).toBeInTheDocument()
    expect(screen.getAllByTestId('admin-table-row')).toHaveLength(3)
  })

  it('hides the empty message when loading failed', () => {
    renderTable({ data: [], isError: true })
    expect(screen.getByTestId('admin-table-error')).toBeInTheDocument()
    expect(screen.queryByText('No hay registros para mostrar')).toBeNull()
  })

  it('keeps the page when the data refreshes', async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }))
    const user = userEvent.setup()
    const { rerender } = renderTable({ data: many })
    await user.click(screen.getByRole('button', { name: '2' }))
    rerender(
      <>
        <AdminTable<Item>
          columns={columns}
          data={many.map((item) => ({ ...item }))}
          getRowId={(row) => String(row.id)}
          createLabel="Crear Nuevo"
          renderCreateForm={() => null}
          renderEditForm={() => null}
          onDelete={jest.fn()}
        />
      </>
    )
    await act(async () => {})
    expect(screen.getAllByTestId('admin-table-row')).toHaveLength(2)
  })

  it('steps back when the current page disappears', async () => {
    const many = Array.from({ length: 11 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }))
    const user = userEvent.setup()
    const { rerender } = renderTable({ data: many })
    await user.click(screen.getByRole('button', { name: '2' }))
    rerender(
      <>
        <AdminTable<Item>
          columns={columns}
          data={many.slice(0, 10)}
          getRowId={(row) => String(row.id)}
          createLabel="Crear Nuevo"
          renderCreateForm={() => null}
          renderEditForm={() => null}
          onDelete={jest.fn()}
        />
      </>
    )
    expect(screen.getAllByTestId('admin-table-row')).toHaveLength(10)
  })

  it('names the pagination previous and next buttons', async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }))
    const user = userEvent.setup()
    renderTable({ data: many })
    await user.click(screen.getByRole('button', { name: 'Página siguiente' }))
    expect(screen.getAllByTestId('admin-table-row')).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Página anterior' }))
    expect(screen.getAllByTestId('admin-table-row')).toHaveLength(10)
  })

  it('searches columns even when the first row has no value for them', async () => {
    const user = userEvent.setup()
    const optional: ColumnDef<{ id: number; name: string; web?: string }>[] = [
      { accessorKey: 'name', header: 'Nombre' },
      { accessorKey: 'web', header: 'Web' },
    ]
    render(
      <AdminTable
        columns={optional}
        data={[
          { id: 1, name: 'Uno' },
          { id: 2, name: 'Dos', web: 'https://dos.edu' },
        ]}
        getRowId={(row) => String(row.id)}
        createLabel="Crear Nuevo"
        renderCreateForm={() => null}
        renderEditForm={() => null}
        onDelete={jest.fn()}
      />
    )
    await user.type(screen.getByRole('textbox', { name: 'Buscar' }), 'dos.edu')
    expect(screen.getAllByTestId('admin-table-row')).toHaveLength(1)
  })

  it('gives header and empty-state elements a data-testid', () => {
    renderTable({ data: [] })
    expect(screen.getByTestId('admin-table-header-row')).toBeInTheDocument()
    expect(screen.getByTestId('admin-table-header-actions')).toBeInTheDocument()
    expect(screen.getByTestId('admin-table-header-name')).toBeInTheDocument()
    expect(screen.getByTestId('admin-table-empty-row')).toBeInTheDocument()
    expect(screen.getByTestId('admin-table-empty-cell')).toBeInTheDocument()
  })
})
