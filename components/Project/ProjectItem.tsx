import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Avatar, Card, Text, Title, UnstyledButton } from '@mantine/core'
import { useQuery } from '@tanstack/react-query'

import Enrollments from 'utils/enrollment/Enrollments'
import { IconBell } from '@tabler/icons-react'
import styles from './ProjectItem.module.css'

import { CurrentUserQueryOptions } from '@/services/currentUser'
import { Url } from '@/services/url'

import EnrollmentButtonRequest from '@/components/Enrollment/Request/EnrollmentButtonRequest'
import InfoMessage from '@/components/Common/InfoMessage/InfoMessage'
import ProjectFavoriteButton from './ProjectFavoriteButton'
import { ProjectDetailsTabs } from './ProjectTeamTabs'
import ProjectInList, { isScraped } from '@/entities/Project/ProjectInList'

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

  const { data: currentUser } = useQuery(CurrentUserQueryOptions.currentUser())

  const handleInterestTagClick = (interestId: number) => {
    Url.appendToUrl(router, pathname, searchQuery, 'interest', [interestId.toString()])
  }

  // Small loader needed?
  if (!project) return <InfoMessage text="No se ha podido cargar el projecto" type="error" />

  const leader = Enrollments.projectLeader(project.enrollments)
  const isLeader = leader !== undefined && currentUser?.id === leader.id
  const [department, ...otherDepartments] = project.researchDepartments
  const scraped = isScraped(project)
  // The API's dates are date-only, parsed as UTC midnight: read the year in UTC too
  const startYear = new Date(scraped ? project.startDate : project.creationDate).getUTCFullYear()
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
          {scraped && (
            <span className={`${styles.badge} ${styles.scraped}`} data-testid="project-card-origin">
              Fuente pública
            </span>
          )}
          <span className={`${styles.badge} ${project.type === 'Formal' ? styles.formal : ''}`}>
            {project.type}
          </span>
          {project.isDown && (
            <span className={`${styles.badge} ${scraped ? '' : styles.discontinued}`}>
              {scraped ? 'Finalizado' : 'Descontinuado'}
            </span>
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
          <span className={styles.dot}>desde {startYear}</span>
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

          <ProjectFavoriteButton
            project={project}
            size="xs"
            className={`${styles.favorite} ${styles.raised}`}
          />

          {/* Nobody here could answer a request to a scraped project */}
          {!scraped && (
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
          )}
        </div>

        {scraped && (
          <div className={styles.who}>
            <span data-testid="project-card-director">
              Dirección <b>{project.director}</b>
            </span>
          </div>
        )}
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
