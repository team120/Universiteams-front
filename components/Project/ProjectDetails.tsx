import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { PDFDownloadLink } from '@react-pdf/renderer'
import {
  Anchor,
  Box,
  Breadcrumbs,
  Button,
  Card,
  Container,
  Drawer,
  Group,
  Modal,
  Skeleton,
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
  IconDownload,
  IconInfoCircle,
  IconFolderOff,
} from '@tabler/icons-react'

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
import EmptyState from '@/components/Common/EmptyState/EmptyState'
import ErrorState from '@/components/Common/ErrorState/ErrorState'
import { verifyEmailNotification } from '@/components/Account/VerifyEmailNotification'
import styles from './ProjectDetails.module.css'

export { ProjectDetailsTabs } from '@/components/Project/ProjectTeamTabs'

interface ProjectDetailsParams {
  id: number
}

// The enrollment states from which a user can ask to join again
const joinableStates = [RequestState.Unenrolled, RequestState.Declined]

// A link with the button role answers Space like a button does (Enter already follows it)
const handleButtonLinkKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
  if (event.key !== ' ') return
  event.preventDefault()
  event.currentTarget.click()
}

const isNotFound = (error: Error) => axios.isAxiosError(error) && error.response?.status === 404

// Breadcrumb, title, meta and actions, then two posts
const ProjectDetailsSkeleton = () => (
  <Container size={1800} px="md" mb="md" data-testid="project-detail-skeleton">
    <Stack gap="md" className={styles.header}>
      <Skeleton height={12} width={160} />
      <Skeleton height={32} width="60%" />
      <Skeleton height={14} width="45%" />
      <Group gap="sm">
        <Skeleton height={36} width={170} />
        <Skeleton height={36} width={64} />
      </Group>
    </Stack>
    <Stack gap="md" mt="xl">
      {[0, 1].map((index) => (
        <Card key={index} data-testid="post-skeleton">
          <Skeleton height={12} width="40%" />
          <Skeleton height={8} mt="md" />
          <Skeleton height={8} mt={6} />
          <Skeleton height={8} mt={6} width="70%" />
        </Card>
      ))}
    </Stack>
  </Container>
)

const ProjectDetails = (props: ProjectDetailsParams) => {
  const {
    data: project,
    error,
    isLoading,
    refetch,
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

  const [deleteOpened, setDeleteOpened] = useState(false)

  const handleDeleteConfirm = () => {
    deleteMutation.mutate()
    setDeleteOpened(false)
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

  if (isLoading) return <ProjectDetailsSkeleton />
  if (error && !isNotFound(error))
    return (
      <ErrorState
        title="No se pudo cargar el proyecto"
        description="Revisa tu conexión y vuelve a intentarlo."
        titleOrder={1}
        // A retry clears the error (there's no data yet), so the skeleton shows while it loads
        onRetry={() => refetch()}
      />
    )
  // Also when a refetch answers 404 after a load: the cached project was deleted
  if (!project || (error && isNotFound(error)))
    return (
      <EmptyState
        icon={<IconFolderOff size={28} stroke={1.5} />}
        title="No se encontró el proyecto"
        description="Puede que lo hayan eliminado o que el enlace esté incompleto."
        titleOrder={1}
        action={
          <Button component={Link} href="/projects" variant="default">
            Ver proyectos
          </Button>
        }
      />
    )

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

  const [department, ...otherDepartments] = project.researchDepartments
  // The API's dates are date-only, parsed as UTC midnight: read the year in UTC too
  const creationYear = new Date(project.creationDate).getUTCFullYear()

  const header = (
    <Box component="header" className={styles.header} data-testid="project-detail-header">
      <nav aria-label="Ruta">
        <Breadcrumbs separator="›" separatorMargin={6} className={styles.breadcrumb}>
          <Anchor component={Link} href="/projects" size="xs">
            Proyectos
          </Anchor>
          {department && (
            <Text span size="xs">
              {department.facility.institution.abbreviation} · {department.facility.abbreviation}
            </Text>
          )}
        </Breadcrumbs>
      </nav>

      <Title order={1} className={styles.title}>
        {project.name}
      </Title>

      <div className={styles.meta} data-testid="project-detail-meta">
        <span className={`${styles.badge} ${project.type === 'Formal' ? styles.formal : ''}`}>
          {project.type}
        </span>
        {project.isDown && (
          <span className={`${styles.badge} ${styles.discontinued}`}>Descontinuado</span>
        )}
        {department && (
          <>
            <span>
              {department.name}
              {otherDepartments.length > 0 ? ` +${otherDepartments.length}` : ''}
            </span>
            <span className={styles.dot}>
              {department.facility.institution.name} · {department.facility.name}
            </span>
          </>
        )}
        <span className={styles.dot}>
          {project.userCount === 1 ? '1 miembro' : `${project.userCount} miembros`}
        </span>
        <span className={styles.dot}>desde {creationYear}</span>
      </div>

      {project.interests.length > 0 && (
        <div className={styles.tags}>
          {project.interests.map((interest) => (
            <Link
              key={interest.id}
              href={`/projects?interest=${interest.id}`}
              className={styles.tag}>
              {interest.name}
            </Link>
          ))}
        </div>
      )}

      <div className={styles.actions} data-testid="project-detail-actions">
        <div className={styles.actionGroup}>
          <EnrollmentButtonRequest
            projectId={project.id}
            requestState={project.requestState}
            requesterMessage={project.requesterMessage}
            adminMessage={project.adminMessage}
            senderName={project.senderName}
            isLeader={isLeader}
          />
          <Button
            variant="default"
            aria-label="Guardar en marcadores"
            aria-pressed={project.isFavorite === true}
            leftSection={
              project.isFavorite ? (
                <IconHeartFilled size={16} color="var(--ut-danger)" aria-hidden="true" />
              ) : (
                <IconHeart size={16} aria-hidden="true" />
              )
            }
            onClick={handleFavoriteClick}>
            {project.favoriteCount}
          </Button>
        </div>

        <div className={styles.actionGroup}>
          {/* The download link itself, styled as a button: one control and one tab stop. It has
              no href until the PDF is ready, hence the tabIndex; Space works as on a button */}
          <Button
            component={PDFDownloadLink}
            document={<ProjectPDF project={project} />}
            fileName={`project_document_${Dates.getDateTimeShort()}.pdf`}
            role="button"
            tabIndex={0}
            onKeyDown={handleButtonLinkKeyDown}
            variant="default"
            aria-label="Exportar a PDF"
            leftSection={<IconDownload size={16} aria-hidden="true" />}>
            <span className={styles.longLabel}>Exportar PDF</span>
            <span className={styles.shortLabel}>PDF</span>
          </Button>

          {/* Leaders and admins */}
          {isAdmin && (
            <>
              <Button
                variant="default"
                leftSection={<IconEdit size={16} aria-hidden="true" />}
                onClick={handleEditClick}>
                Editar
              </Button>
              <Button
                variant="subtle"
                className={styles.danger}
                leftSection={<IconTrash size={16} aria-hidden="true" />}
                onClick={() => setDeleteOpened(true)}>
                Eliminar
              </Button>
            </>
          )}
        </div>
      </div>

      <Modal
        opened={deleteOpened}
        onClose={() => setDeleteOpened(false)}
        title="Eliminar proyecto"
        centered>
        <Text>{`El proyecto '${project.name}' será eliminado permanentemente, con sus publicaciones y comentarios.`}</Text>
        <Text mt="xs">¿Estás seguro?</Text>
        <Group justify="flex-end" gap="sm" mt="lg">
          <Button variant="default" onClick={() => setDeleteOpened(false)}>
            Cancelar
          </Button>
          <Button color="red" onClick={handleDeleteConfirm}>
            Eliminar
          </Button>
        </Group>
      </Modal>
    </Box>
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
              onClick={() => setTeamOpened(true)}>
              Miembros {project.userCount}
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
      <Stack gap="xl">
        {header}
        <div className={styles.columns}>
          <div className={styles.feed}>{feed}</div>
          <Stack gap="md" className={styles.side}>
            <ProjectAbout project={project} />
            <ProjectTeamTabs project={project} isAdmin={isAdmin} />
          </Stack>
        </div>
      </Stack>
    </Container>
  )
}

export default ProjectDetails
