import React, { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PDFDownloadLink } from '@react-pdf/renderer'
import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Drawer,
  Flex,
  Group,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { notifications } from '@mantine/notifications'
import { modals } from '@mantine/modals'
import {
  IconHeartFilled,
  IconHeart,
  IconUsersGroup,
  IconEdit,
  IconTrash,
  IconPdf,
  IconInfoCircle,
} from '@tabler/icons-react'

import ApiErrors from 'utils/string/ApiErrors'
import Dates from 'utils/string/Dates'
import Enrollments from 'utils/enrollment/Enrollments'
import Theme from 'src/app/theme'

import { CurrentUserQueryOptions } from '@/services/currentUser'
import { Projects, ProjectsQueryKey } from '@/services/projects'
import { RequestState } from '@/entities/Project/ProjectInList'

import EnrollmentButtonRequest from '@/components/Enrollment/Request/EnrollmentButtonRequest'
import { EnrollmentRequestCreate } from '@/components/Enrollment/Request/EnrollmentRequestCreate'
import { NotLoggedError } from '@/components/Account/NotLoggedError'
import PostFeed, { PostFeedViewer } from '@/components/Post/PostFeed'
import ProjectAbout from '@/components/Project/ProjectAbout'
import ProjectPDF from '@/components/Project/ProjectPDF'
import ProjectTeamTabs from '@/components/Project/ProjectTeamTabs'
import SkeletonFull from '@/components/Common/Loader/SkeletonFull'
import { verifyEmailNotification } from '@/components/Account/VerifyEmailNotification'

export { ProjectDetailsTabs } from '@/components/Project/ProjectTeamTabs'

interface ProjectDetailsParams {
  id: number
}

// The enrollment states from which a user can ask to join again
const joinableStates = [RequestState.Unenrolled, RequestState.Declined]

const ProjectDetails = (props: ProjectDetailsParams) => {
  const {
    data: project,
    error,
    isLoading,
  } = useQuery({
    queryKey: [ProjectsQueryKey, props.id],
    queryFn: () => Projects.getProject(props.id),
  })

  // Only current admins and leaders get the request count
  const isAdmin =
    project?.requestEnrollmentCount !== undefined && project?.requestEnrollmentCount !== null

  const queryClient = useQueryClient()

  const {
    data: currentUser,
    error: errorCurrentUser,
    isLoading: isLoadingCurrentUser,
  } = useQuery(CurrentUserQueryOptions.currentUser())

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (errorCurrentUser || !currentUser) {
        notifications.show({
          title: 'Debes iniciar sesión para eliminar un proyecto',
          color: 'red',
          message: <NotLoggedError action="eliminar proyecto" />,
        })

        return Promise.reject('User not logged in')
      }

      if (currentUser?.isEmailVerified === false) {
        notifications.show(verifyEmailNotification('eliminar proyecto'))

        return Promise.reject('Email not verified')
      }

      if (!isAdmin || !project) {
        notifications.show({
          title: 'Debes tener el rol de líder de proyecto para eliminar este proyecto',
          color: 'red',
          message:
            'Solo puedes eliminar los proyectos en los que tienes el rol de líder. Consulta al líder de tu proyecto para realizar esta acción',
        })

        return Promise.reject('No leader role')
      }

      return Projects.deleteProject(project.id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ProjectsQueryKey] })
      router.push(
        '/projects?requestState=Accepted&requestState=Kicked&sortBy=requestEnrollmentCount&inAscendingOrder=false'
      )
    },
  })

  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (errorCurrentUser || !currentUser) {
        notifications.show({
          title: 'Debes iniciar sesión para guardar proyectos',
          color: 'red',
          message: <NotLoggedError action="guardar proyectos" />,
        })

        return Promise.reject('User not logged in')
      }

      if (currentUser?.isEmailVerified === false) {
        notifications.show(verifyEmailNotification('guardar proyectos'))

        return Promise.reject('Email not verified')
      }

      return project?.isFavorite ? Projects.unfavorite(project!.id) : Projects.favorite(project!.id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ProjectsQueryKey] })
    },
  })

  const handleFavoriteClick = () => {
    favoriteMutation.mutate()
  }

  const handleEditClick = () => {
    router.push(`/projects/${project?.id}/edit`)
  }

  const handleDeleteClick = () => {
    modals.open({
      title: 'Eliminar proyecto',
      centered: true,
      children: (
        <Group mt={'1rem'}>
          <Group>
            <Text>{`El proyecto '${project?.name}' será eliminado permanentemente.`}</Text>
            <Text>{'¿Estás seguro?'}</Text>
          </Group>
          <Group>
            <Button
              onClick={() => {
                deleteMutation.mutate()
                modals.closeAll()
              }}>
              Eliminar
            </Button>
          </Group>
        </Group>
      ),
    })
  }

  const router = useRouter()
  const searchParams = useSearchParams()

  // Read on the first render, so mobile never mounts the desktop layout for a frame. The server
  // has no project yet and renders no layout, so this can't mismatch on hydration
  const isMobile = useMediaQuery(`(max-width: ${Theme.breakpoints?.lg})`, undefined, {
    getInitialValueInEffect: false,
  })
  const [aboutOpened, setAboutOpened] = useState(false)
  // A link to a tab (e.g. the requests, from the projects list) opens the members on mobile
  const [teamOpened, setTeamOpened] = useState(() => searchParams.has('activeTab'))

  const handleInterestTagClick = (interestId: number) => {
    router.push(`/projects?interest=${interestId}`)
  }

  const handleDepartmentBadgeClick = (
    institutionId: number,
    facilityId: number,
    departmentId: number
  ) => {
    router.push(
      `/projects?university=${institutionId}&facility=${facilityId}&department=${departmentId}`
    )
  }

  // Same checks as the header's request button, which stays the only "Solicitar inscripción"
  const handleRequestToJoinClick = () => {
    if (currentUser?.isEmailVerified === false) {
      notifications.show(verifyEmailNotification('solicitar inscripciones'))
      return
    }

    modals.open({
      title: 'Solicitar inscripción',
      centered: true,
      children: <EnrollmentRequestCreate projectId={props.id} />,
    })
  }

  if (isLoading) return <SkeletonFull />
  if (error)
    return <Alert color="red">{ApiErrors.message(error, 'No se pudo cargar el proyecto')}</Alert>
  if (!project) return <Alert color="red">No se encontró el proyecto</Alert>

  const viewer: PostFeedViewer | undefined = isLoadingCurrentUser
    ? undefined
    : errorCurrentUser || !currentUser
      ? 'visitor'
      : project.requestState === RequestState.Accepted
        ? 'member'
        : 'non-member'
  const canRequestToJoin = !project.requestState || joinableStates.includes(project.requestState)
  const leader = Enrollments.projectLeader(project.enrollments)
  const isLeader = leader !== undefined && currentUser?.id === leader.id

  const header = (
    <Card p="md" withBorder data-testid="project-detail-header">
      <Title order={1} size="h2">
        {project.name}
      </Title>
      <Group gap="xs" mt="xs">
        <Badge color="gray" variant="outline">
          {project.type}
        </Badge>
        {project.researchDepartments.map((department) => (
          <Badge
            key={department.id}
            color="pink.6"
            variant="light"
            component="button"
            style={{ cursor: 'pointer' }}
            onClick={() =>
              handleDepartmentBadgeClick(
                department.facility.institution.id,
                department.facility.id,
                department.id
              )
            }>
            {department.facility.institution.abbreviation} | {department.facility.abbreviation} |{' '}
            {department.name}
          </Badge>
        ))}
      </Group>

      <Group gap={'0.5rem'} mt={'1rem'}>
        {project.interests.map((interest) => (
          <Badge
            variant="dot"
            key={interest.id}
            color="blue.6"
            size="lg"
            style={{ cursor: 'pointer' }}
            onClick={() => handleInterestTagClick(interest.id)}>
            {interest.name}
          </Badge>
        ))}
      </Group>

      <Flex justify="flex-end" align="center" gap={'1rem'} wrap="wrap">
        <EnrollmentButtonRequest
          projectId={project.id}
          requestState={project.requestState}
          requesterMessage={project.requesterMessage}
          adminMessage={project.adminMessage}
          senderName={project.senderName}
          isLeader={isLeader}
        />
        <Group gap={'0.25rem'}>
          <ActionIcon
            variant="transparent"
            aria-label="Guardar en marcadores"
            onClick={handleFavoriteClick}
            size="lg"
            color={project.isFavorite ? 'blue' : 'gray'}>
            {project.isFavorite ? <IconHeartFilled /> : <IconHeart />}
          </ActionIcon>
          <Text size="sm">{project.favoriteCount}</Text>
        </Group>
        <PDFDownloadLink
          document={<ProjectPDF project={project} />}
          fileName={`project_document_${Dates.getDateTimeShort()}.pdf`}>
          {() => (
            <ActionIcon variant="transparent" aria-label="Exportar a PDF" size="lg" color="blue">
              <IconPdf />
            </ActionIcon>
          )}
        </PDFDownloadLink>

        {/* Admin */}
        {isAdmin && (
          <>
            <ActionIcon
              variant="transparent"
              aria-label="Editar"
              onClick={handleEditClick}
              size="lg"
              color={'orange.6'}>
              <IconEdit />
            </ActionIcon>
            <ActionIcon
              variant="transparent"
              aria-label="Eliminar"
              onClick={handleDeleteClick}
              size="lg"
              color={'red.6'}>
              <IconTrash />
            </ActionIcon>
          </>
        )}
      </Flex>
    </Card>
  )

  const feed = (
    <PostFeed
      projectId={project.id}
      viewer={viewer}
      currentUserId={currentUser?.id}
      canModerate={isAdmin}
      onRequestToJoin={canRequestToJoin ? handleRequestToJoinClick : undefined}
    />
  )

  if (isMobile) {
    return (
      <Container size="lg" px="md" mb="md">
        <Stack gap="md">
          {header}
          <Group grow gap="sm">
            <Button
              variant="default"
              leftSection={<IconInfoCircle />}
              onClick={() => setAboutOpened(true)}>
              Acerca del proyecto
            </Button>
            <Button
              variant="default"
              leftSection={<IconUsersGroup />}
              rightSection={
                <Badge color="blue" variant="filled">
                  {project.userCount}
                </Badge>
              }
              onClick={() => setTeamOpened(true)}>
              Miembros
            </Button>
          </Group>
          {feed}
        </Stack>

        <Drawer
          opened={aboutOpened}
          onClose={() => setAboutOpened(false)}
          title="Acerca del proyecto"
          position="bottom"
          size="85%">
          <ProjectAbout project={project} withTitle={false} />
        </Drawer>
        <Drawer
          opened={teamOpened}
          onClose={() => setTeamOpened(false)}
          title="Miembros"
          position="bottom"
          size="85%">
          <ProjectTeamTabs project={project} isAdmin={isAdmin} />
        </Drawer>
      </Container>
    )
  }

  return (
    <Container size={1800} px="md" mb="md">
      <Stack gap="md">
        {header}
        <Box h="xs" aria-hidden />
        {/* Without outer gutters, so the side cards line up with the header's edges */}
        <Flex gap="md" align="flex-start">
          <Box style={{ flex: 2, minWidth: 0 }}>{feed}</Box>
          <Stack gap="md" style={{ flex: 1, minWidth: 0 }}>
            <ProjectAbout project={project} />
            <ProjectTeamTabs project={project} isAdmin={isAdmin} />
          </Stack>
        </Flex>
      </Stack>
    </Container>
  )
}

export default ProjectDetails
