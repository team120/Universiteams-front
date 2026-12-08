import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Avatar, Button, Card, Text, Title, UnstyledButton } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import Enrollments from 'utils/enrollment/Enrollments'
import { IconBell, IconHeart, IconHeartFilled } from '@tabler/icons-react'
import styles from './ProjectItem.module.css'

import { CurrentUserQueryOptions } from '@/services/currentUser'
import { Projects, ProjectsQueryKey } from '@/services/projects'
import { Url } from '@/services/url'

import EnrollmentButtonRequest from '@/components/Enrollment/Request/EnrollmentButtonRequest'
import InfoMessage from '@/components/Common/InfoMessage/InfoMessage'
import { NotLoggedError } from '@/components/Account/NotLoggedError'
import { ProjectDetailsTabs } from './ProjectTeamTabs'
import ProjectInList from '@/entities/Project/ProjectInList'
import { verifyEmailNotification } from '@/components/Account/VerifyEmailNotification'

interface ProjectItemProps {
  project?: ProjectInList
}

const initials = (firstName: string, lastName: string) =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()

const ProjectItem = (props: ProjectItemProps) => {
  const project = props.project

  const searchQuery = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const queryClient = useQueryClient()

  const { data: currentUser, error: errorCurrentUser } = useQuery(
    CurrentUserQueryOptions.currentUser()
  )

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

  const handleInterestTagClick = (interestId: number) => {
    Url.appendToUrl(router, pathname, searchQuery, 'interest', [interestId.toString()])
  }

  // Small loader needed?
  if (!project) return <InfoMessage text="No se ha podido cargar el projecto" type="error" />

  const leader = Enrollments.projectLeader(project.enrollments)
  const isLeader = leader !== undefined && currentUser?.id === leader.id
  const [department, ...otherDepartments] = project.researchDepartments
  // The API's dates are date-only, parsed as UTC midnight: read the year in UTC too
  const creationYear = new Date(project.creationDate).getUTCFullYear()
  const requestCount = project.requestEnrollmentCount ?? 0

  return (
    <Card component="article" data-testid="project-card" className={styles.card}>
      <div className={styles.content}>
        <Title order={2} className={styles.title}>
          <Link
            href={`/projects/${project.id}`}
            className={styles.titleLink}
            data-testid="project-card-title">
            {project.name}
          </Link>
        </Title>

        <div className={styles.meta} data-testid="project-card-meta">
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
                {department.facility.institution.abbreviation} · {department.facility.abbreviation}
              </span>
            </>
          )}
          <span className={styles.dot}>desde {creationYear}</span>
        </div>

        {project.summary && (
          <Text lineClamp={2} className={styles.summary} data-testid="project-card-summary">
            {project.summary}
          </Text>
        )}

        {project.interests.length > 0 && (
          <div className={styles.tags}>
            {project.interests.map((interest) => (
              <UnstyledButton
                key={interest.id}
                className={`${styles.tag} ${styles.raised}`}
                onClick={() => handleInterestTagClick(interest.id)}>
                {interest.name}
              </UnstyledButton>
            ))}
          </div>
        )}
      </div>

      <div className={styles.actions}>
        <div className={styles.buttons}>
          {requestCount > 0 && (
            <UnstyledButton
              aria-label="Solicitudes de inscripción"
              className={`${styles.requests} ${styles.raised}`}
              onClick={() =>
                router.push(`/projects/${project.id}?activeTab=${ProjectDetailsTabs.Requests}`)
              }>
              <IconBell size={14} aria-hidden="true" />
              {requestCount} {requestCount === 1 ? 'solicitud' : 'solicitudes'}
            </UnstyledButton>
          )}

          <Button
            variant="default"
            size="xs"
            aria-label="Guardar en marcadores"
            aria-pressed={project.isFavorite === true}
            className={`${styles.favorite} ${styles.raised}`}
            leftSection={
              project.isFavorite ? (
                <IconHeartFilled size={16} color="var(--ut-danger)" aria-hidden="true" />
              ) : (
                <IconHeart size={16} aria-hidden="true" />
              )
            }
            onClick={() => favoriteMutation.mutate()}>
            {project.favoriteCount}
          </Button>

          <div className={`${styles.join} ${styles.raised}`}>
            <EnrollmentButtonRequest
              projectId={project.id}
              requestState={project.requestState}
              requesterMessage={project.requesterMessage}
              adminMessage={project.adminMessage}
              senderName={project.senderName}
              isLeader={isLeader}
            />
          </div>
        </div>

        {leader && (
          <div className={styles.who}>
            <Avatar size={24} aria-hidden="true">
              {initials(leader.firstName, leader.lastName)}
            </Avatar>
            <span data-testid="project-card-leader">
              Líder{' '}
              <b>
                {leader.firstName} {leader.lastName}
              </b>
              {project.userCount > 1 ? ` · +${project.userCount - 1}` : ''}
            </span>
          </div>
        )}
        {!leader && project.userCount > 0 && (
          <div className={styles.who}>
            <span data-testid="project-card-members">
              {project.userCount === 1 ? '1 persona' : `${project.userCount} personas`}
            </span>
          </div>
        )}
      </div>
    </Card>
  )
}

export default ProjectItem
