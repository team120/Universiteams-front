'use client'
import React, { useEffect, useState } from 'react'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  Row,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import {
  ActionIcon,
  Alert,
  Button,
  Flex,
  LoadingOverlay,
  Modal,
  Pagination,
  Progress,
  Table,
  Text,
  TextInput,
  Tooltip,
  UnstyledButton,
} from '@mantine/core'
import { IconArrowDown, IconArrowUp, IconEdit, IconSearch, IconTrash } from '@tabler/icons-react'

export interface AdminTableProps<T> {
  columns: ColumnDef<T>[]
  data: T[]
  getRowId: (row: T) => string
  isFetching?: boolean
  isSaving?: boolean
  isError?: boolean
  createLabel: string
  renderCreateForm: (onClose: () => void) => React.ReactNode
  renderEditForm: (row: T, onClose: () => void) => React.ReactNode
  onDelete: (row: T) => void
}

const PAGE_SIZE = 10

function AdminTable<T>({
  columns,
  data,
  getRowId,
  isFetching,
  isSaving,
  isError,
  createLabel,
  renderCreateForm,
  renderEditForm,
  onDelete,
}: AdminTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [creating, setCreating] = useState(false)
  const [editingRow, setEditingRow] = useState<Row<T> | null>(null)

  const table = useReactTable({
    columns,
    data,
    getRowId,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    // TanStack defaults to the first row's value type, which breaks for optional or nested values
    getColumnCanGlobalFilter: () => true,
    initialState: { pagination: { pageSize: PAGE_SIZE } },
  })

  const rows = table.getRowModel().rows
  const pageCount = table.getPageCount()
  const pageIndex = table.getState().pagination.pageIndex

  // The page index is kept when data refreshes (edit, delete); step back if the page no longer exists.
  useEffect(() => {
    if (pageIndex > 0 && pageIndex >= pageCount) table.setPageIndex(Math.max(pageCount - 1, 0))
  }, [pageIndex, pageCount, table])
  const colSpan = columns.length + 1

  return (
    <div data-testid="admin-table">
      <Flex justify="space-between" align="center" gap="md" mb="md" wrap="wrap">
        <Button onClick={() => setCreating(true)}>{createLabel}</Button>
        <TextInput
          aria-label="Buscar"
          placeholder="Buscar"
          leftSection={<IconSearch size={16} />}
          value={globalFilter}
          onChange={(event) => {
            setGlobalFilter(event.currentTarget.value)
            table.setPageIndex(0)
          }}
        />
      </Flex>
      {isError && (
        <Alert color="red" mb="md" data-testid="admin-table-error">
          Error al cargar los datos
        </Alert>
      )}
      {isFetching && (
        <Progress
          value={100}
          animated
          size="xs"
          aria-label="Actualizando datos"
          data-testid="admin-table-progress"
        />
      )}
      <div style={{ position: 'relative', minHeight: '500px', overflowX: 'auto' }}>
        <LoadingOverlay visible={!!isSaving} />
        <Table striped highlightOnHover>
          <Table.Thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <Table.Tr key={headerGroup.id} data-testid="admin-table-header-row">
                <Table.Th data-testid="admin-table-header-actions">Acciones</Table.Th>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  return (
                    <Table.Th
                      key={header.id}
                      data-testid={`admin-table-header-${header.column.id.replace(/[._]/g, '-')}`}
                      aria-sort={
                        sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'
                      }>
                      <UnstyledButton
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          fontWeight: 'inherit',
                        }}>
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sorted === 'asc' && <IconArrowUp size={14} />}
                        {sorted === 'desc' && <IconArrowDown size={14} />}
                      </UnstyledButton>
                    </Table.Th>
                  )
                })}
              </Table.Tr>
            ))}
          </Table.Thead>
          <Table.Tbody>
            {rows.length === 0 ? (
              isError ? null : (
                <Table.Tr data-testid="admin-table-empty-row">
                  <Table.Td colSpan={colSpan} data-testid="admin-table-empty-cell">
                    <Text ta="center" c="dimmed">
                      No hay registros para mostrar
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )
            ) : (
              rows.map((row) => (
                <Table.Tr key={row.id} data-testid="admin-table-row">
                  <Table.Td data-testid="admin-table-cell-actions">
                    <Flex gap="md">
                      <Tooltip label="Editar">
                        <ActionIcon aria-label="Editar" onClick={() => setEditingRow(row)}>
                          <IconEdit />
                        </ActionIcon>
                      </Tooltip>
                      <Tooltip label="Eliminar">
                        <ActionIcon
                          aria-label="Eliminar"
                          color="red"
                          onClick={() => onDelete(row.original)}>
                          <IconTrash />
                        </ActionIcon>
                      </Tooltip>
                    </Flex>
                  </Table.Td>
                  {row.getVisibleCells().map((cell) => (
                    <Table.Td
                      key={cell.id}
                      data-testid={`admin-table-cell-${cell.column.id.replace(/[._]/g, '-')}`}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </Table.Td>
                  ))}
                </Table.Tr>
              ))
            )}
          </Table.Tbody>
        </Table>
      </div>
      {pageCount > 1 && (
        <Flex justify="flex-end" mt="md">
          <Pagination
            total={pageCount}
            value={pageIndex + 1}
            onChange={(page) => table.setPageIndex(page - 1)}
            getControlProps={(control) =>
              control === 'previous'
                ? { 'aria-label': 'Página anterior' }
                : control === 'next'
                  ? { 'aria-label': 'Página siguiente' }
                  : {}
            }
          />
        </Flex>
      )}
      <Modal opened={creating} onClose={() => setCreating(false)} withCloseButton={false} centered>
        {creating && renderCreateForm(() => setCreating(false))}
      </Modal>
      <Modal
        opened={editingRow !== null}
        onClose={() => setEditingRow(null)}
        withCloseButton={false}
        centered>
        {editingRow && renderEditForm(editingRow.original, () => setEditingRow(null))}
      </Modal>
    </div>
  )
}

export default AdminTable
