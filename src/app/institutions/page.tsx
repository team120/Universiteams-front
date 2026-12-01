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
import { Institutions, InstitutionQueryKey } from '../../../services/institutions'
import InstitutionEditForm from '../../../components/Institution/InstitutionEditForm'
import InstitutionCreateForm from '../../../components/Institution/InstitutionCreateForm'
import Institution from '../../../entities/Institution'

const InstitutionAdminPage: NextPage = () => {
  const router = useRouter()

  const handleGoToLoginClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    router.push('/account/login')
  }

  const currentUserQuery = useQuery(CurrentUserQueryOptions.currentUser())

  const queryClient = useQueryClient()

  const columns = useMemo<ColumnDef<Institution>[]>(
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
    ],
    []
  )

  const institutionsQuery = useQuery({
    queryKey: [InstitutionQueryKey],
    queryFn: () => Institutions.getInstitutions(),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => Institutions.deleteInstitution(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [InstitutionQueryKey] })
      notifications.show({
        title: 'Institución eliminada',
        message: 'La institución se ha eliminado exitosamente',
        color: 'green',
      })
      modals.closeAll()
    },
    onError: (error: AxiosError) => {
      notifications.show({
        title: 'Error al eliminar la institución',
        message: (error.response?.data as { message: string }).message ?? error.message,
        color: 'red',
      })
      modals.closeAll()
    },
  })

  const openDeleteConfirmModal = (item: Institution) =>
    modals.openConfirmModal({
      title: '¿Está seguro que desea eliminar esta institución?',
      children: (
        <Text>
          ¿Está seguro que desea eliminar la institución {item.name}? Esta acción no se puede
          deshacer.
        </Text>
      ),
      labels: { confirm: 'Eliminar', cancel: 'Cancelar' },
      confirmProps: { color: 'red' },
      onConfirm: () => deleteMutation.mutate(item.id),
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

  if (institutionsQuery.isLoading) return <SkeletonFull />

  return (
    <AdminTable
      columns={columns}
      data={institutionsQuery.data ?? []}
      getRowId={(row) => String(row.id)}
      isLoading={institutionsQuery.isLoading}
      isFetching={institutionsQuery.isFetching}
      isSaving={deleteMutation.isPending}
      isError={institutionsQuery.isError}
      createLabel="Crear Nueva Institución"
      renderCreateForm={(onClose) => <InstitutionCreateForm onClose={onClose} />}
      renderEditForm={(row, onClose) => <InstitutionEditForm institution={row} onClose={onClose} />}
      onDelete={openDeleteConfirmModal}
    />
  )
}

export default InstitutionAdminPage
