'use client'
import React, { useMemo } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import AdminTable from '../../../components/Common/AdminTable/AdminTable'
import { NextPage } from 'next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Anchor, Box, Center, Text } from '@mantine/core'
import { IconAlertCircle, IconArrowLeft } from '@tabler/icons-react'
import { notifications } from '@mantine/notifications'
import { modals } from '@mantine/modals'
import { CurrentUserQueryOptions, UserSystemRole } from '../../../services/currentUser'
import { AxiosError } from 'axios'
import { useRouter } from 'next/navigation'
import SkeletonFull from '../../../components/Common/Loader/SkeletonFull'
import {
  DepartmentsQueryKey,
  ResearchDepartmentRelations,
  ResearchDepartments,
} from '../../../services/departments'
import ResearchDepartment from '../../../entities/ResearchDepartment'
import DepartmentCreateForm from '../../../components/Department/DepartmentCreateForm'
import DepartmentUpdateForm from '../../../components/Department/DepartmentUpdateForm'

const DepartmentsAdminPage: NextPage = () => {
  const router = useRouter()

  const handleGoToLoginClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    router.push('/account/login')
  }

  const currentUserQuery = useQuery(CurrentUserQueryOptions.currentUser())

  const queryClient = useQueryClient()

  const columns = useMemo<ColumnDef<ResearchDepartment>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Nombre',
      },
      {
        accessorKey: 'abbreviation',
        header: 'Abreviatura',
      },
      {
        accessorKey: 'web',
        header: 'Web',
      },
      {
        accessorKey: 'facility.institution.name',
        header: 'Institución',
      },
      {
        accessorKey: 'facility.name',
        header: 'Regional',
      },
    ],
    []
  )

  const deleteMutation = useMutation({
    mutationFn: (id: number) => ResearchDepartments.deleteDepartment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DepartmentsQueryKey] })
      notifications.show({
        title: 'Departmento eliminado',
        message: 'La departmento se ha eliminado exitosamente',
        color: 'green',
      })
      modals.closeAll()
    },
    onError: (error: AxiosError) => {
      notifications.show({
        title: 'Error al eliminar el departmento',
        message: (error.response?.data as { message: string }).message ?? error.message,
        color: 'red',
      })
      modals.closeAll()
    },
  })

  const openDeleteConfirmModal = (item: ResearchDepartment) =>
    modals.openConfirmModal({
      title: `¿Está seguro que desea eliminar el departamento ${item.name}?`,
      children: <Text>Esta acción no se puede deshacer.</Text>,
      labels: { confirm: 'Eliminar', cancel: 'Cancelar' },
      confirmProps: { color: 'red' },
      onConfirm: () => deleteMutation.mutate(item.id),
    })

  const departmentsQuery = useQuery({
    queryKey: [DepartmentsQueryKey],
    queryFn: () =>
      ResearchDepartments.getResearchDepartments({
        relations: [ResearchDepartmentRelations.institution, ResearchDepartmentRelations.facility],
      }),
  })

  if (currentUserQuery.isLoading) return <SkeletonFull />

  if (
    currentUserQuery.error instanceof AxiosError &&
    currentUserQuery.error.response?.status === 401
  ) {
    return (
      <>
        <Alert variant="light" color="red.6" title="Error" icon={<IconAlertCircle />}>
          <Text size="lg" style={{ weight: 500 }} mb="xs">
            Debes estar autenticado para acceder a esta página
          </Text>
          <Anchor size="md" onClick={handleGoToLoginClick}>
            <Center inline>
              <IconArrowLeft stroke={1.5} />
              <Box ml={5}>Ir a la página de inicio de sesión</Box>
            </Center>
          </Anchor>
        </Alert>
      </>
    )
  }

  if (currentUserQuery.data?.systemRole !== UserSystemRole.ADMIN) {
    return (
      <>
        <Alert variant="light" color="red.6" title="Error" icon={<IconAlertCircle />}>
          <Text size="lg" style={{ weight: 500 }} mb="xs">
            No tiene permisos para acceder a esta página
          </Text>
        </Alert>
      </>
    )
  }

  if (departmentsQuery.isLoading) return <SkeletonFull />

  return (
    <AdminTable
      columns={columns}
      data={departmentsQuery.data ?? []}
      getRowId={(row) => String(row.id)}
      isLoading={departmentsQuery.isLoading}
      isFetching={departmentsQuery.isFetching}
      isSaving={deleteMutation.isPending}
      isError={departmentsQuery.isError}
      createLabel="Crear Nuevo Departmento"
      renderCreateForm={(onClose) => <DepartmentCreateForm onClose={onClose} />}
      renderEditForm={(row, onClose) => <DepartmentUpdateForm facility={row} onClose={onClose} />}
      onDelete={openDeleteConfirmModal}
    />
  )
}

export default DepartmentsAdminPage
