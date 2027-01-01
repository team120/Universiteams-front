'use client'
import React from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { Alert, Button, Title } from '@mantine/core'
import { IconInfoCircle } from '@tabler/icons-react'

import Project from '@/entities/Project/Project'
import { Scraped, isScraped } from '@/entities/Project/ProjectInList'
import { Projects, ProjectsQueryKey } from '@/services/projects'
import Env from 'utils/config/Env'
import Dates from 'utils/string/Dates'
import Urls from 'utils/string/Urls'
import {
  correctionHref,
  facilityHref,
  facilityName,
  interestFormHref,
} from 'utils/project/scrapedProject'
import ProjectFavoriteButton from './ProjectFavoriteButton'
import ProjectNotFound from './ProjectNotFound'
import headerStyles from './ProjectDetails.module.css'
import styles from './ScrapedProjectDetails.module.css'

interface ScrapedProjectDetailsProps {
  // As the server read it, without what depends on the user
  project: Scraped<Project>
}

// A project read from a university's public list: its facts and where they come from. Nobody
// manages it here, so it has no posts, members or requests
const ScrapedProjectDetails = (props: ScrapedProjectDetailsProps) => {
  const { data, error } = useQuery({
    queryKey: [ProjectsQueryKey, props.project.id],
    queryFn: () => Projects.getProject(props.project.id),
    initialData: props.project,
    // Old, so the browser asks for it again with the user's session
    initialDataUpdatedAt: 0,
  })
  // Taken down after the server read it
  if (axios.isAxiosError(error) && error.response?.status === 404) return <ProjectNotFound />

  const project = data && isScraped(data) ? data : props.project
  const department = project.researchDepartments[0]
  const place = facilityName(project)
  const listHref = facilityHref(project)
  const interestHref = interestFormHref(Env.interestFormUrl, project.externalCode)
  const facts: [string, React.ReactNode][] = [
    ['Dirección', project.director],
    ...(project.coDirector ? [['Codirección', project.coDirector] as [string, string]] : []),
    ...(department && listHref
      ? [
          [
            'Regional',
            <Link key="facility" href={listHref} className={styles.link}>
              {place}
            </Link>,
          ] as [string, React.ReactNode],
          ['Área', department.name] as [string, string],
        ]
      : []),
    ['Inicio', Dates.formatDateInWords(project.startDate)],
    ['Fin', Dates.formatDateInWords(project.endDate)],
    ['Código', project.externalCode],
  ]

  return (
    <article className={styles.page} data-testid="scraped-project">
      <header className={headerStyles.header}>
        <nav aria-label="Ruta" className={headerStyles.breadcrumb}>
          <Link href="/projects">Proyectos</Link>
          {listHref && (
            <>
              {' › '}
              <Link href={listHref}>{place}</Link>
            </>
          )}
        </nav>
        <Title order={1} className={headerStyles.title}>
          {project.name}
        </Title>
        <div className={headerStyles.meta} data-testid="scraped-project-meta">
          <span className={`${headerStyles.badge} ${headerStyles.scraped}`}>Fuente pública</span>
          {project.isDown && <span className={headerStyles.badge}>Finalizado</span>}
        </div>
        <div className={headerStyles.actionGroup}>
          {/* A finished project takes no one in */}
          {interestHref && !project.isDown && (
            <Button
              component="a"
              href={interestHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="scraped-project-interest">
              Me interesa
            </Button>
          )}
          <ProjectFavoriteButton project={project} />
        </div>
      </header>

      <Alert role="note" icon={<IconInfoCircle size={20} />} data-testid="scraped-project-notice">
        Estos datos se tomaron de las fuentes públicas que figuran abajo. El equipo del proyecto no
        los publicó en Universiteams, así que aquí no se pueden enviar solicitudes de inscripción.
        Este no es un sitio oficial de la universidad.
      </Alert>

      <dl className={styles.facts} data-testid="scraped-project-facts">
        {facts.map(([name, value]) => (
          <React.Fragment key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </React.Fragment>
        ))}
      </dl>

      <div className={styles.small}>
        {project.sources.map(({ id, name, url, readOn }) => (
          <div key={id} data-testid="scraped-project-source">
            Fuente:{' '}
            <a
              href={Urls.externalHref(url)}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}>
              {name}
            </a>
            , consultada el {Dates.formatDateInWords(readOn)}.
          </div>
        ))}
        <div>
          ¿Hay un error, o prefieres que el proyecto no aparezca?{' '}
          <a
            href={correctionHref(Env.contactMail, project.externalCode)}
            className={styles.link}
            data-testid="scraped-project-correction">
            Pide una corrección o la baja
          </a>
          .
        </div>
      </div>
    </article>
  )
}

export default ScrapedProjectDetails
