import React from 'react'
import Link from 'next/link'
import { Button } from '@mantine/core'
import { projectStatus, sourceOf } from '../../utils/catalog/catalog'
import { correctionHref, interestFormHref } from '../../utils/catalog/contact'
import { statusLabels } from '../../utils/catalog/filters'
import { slugify } from '../../utils/catalog/slugify'
import type { CatalogProject } from '../../utils/catalog/types'
import Env from '../../utils/config/Env'
import Dates from '../../utils/string/Dates'
import CatalogPage from './CatalogPage'
import styles from './Catalog.module.css'

interface CatalogProjectDetailsProps {
  project: CatalogProject
}

const CatalogProjectDetails = ({ project }: CatalogProjectDetailsProps) => {
  const status = projectStatus(project)
  const facultyPath = `/catalog/faculties/${slugify(project.faculty)}`
  const interestHref = interestFormHref(Env.interestFormUrl, project.code)
  const facts: [string, React.ReactNode][] = [
    ['Dirección', project.director],
    ...(project.coDirector ? [['Codirección', project.coDirector] as [string, string]] : []),
    [
      'Facultad',
      <Link key="faculty" href={facultyPath} className={styles.link}>
        UTN Facultad Regional {project.faculty}
      </Link>,
    ],
    [
      'Área',
      <Link key="area" href={`/catalog/areas/${slugify(project.area)}`} className={styles.link}>
        {project.area}
      </Link>,
    ],
    ['Inicio', Dates.formatDateInWords(project.startDate)],
    ['Fin', Dates.formatDateInWords(project.endDate)],
    ['Código', project.code],
  ]

  return (
    <CatalogPage
      title={project.title}
      breadcrumb={[
        { text: 'Catálogo de proyectos', href: '/catalog' },
        { text: `UTN ${project.faculty}`, href: facultyPath },
      ]}
      intro={
        <span className={styles.badge} data-status={status} data-testid="catalog-project-status">
          {statusLabels[status]}
        </span>
      }>
      {project.abstract && <p className={styles.intro}>{project.abstract}</p>}
      <dl className={styles.facts} data-testid="catalog-project-facts">
        {facts.map(([name, value]) => (
          <React.Fragment key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </React.Fragment>
        ))}
      </dl>
      {/* A finished project takes no one in */}
      {interestHref && status === 'active' && (
        <div>
          <Button
            component="a"
            href={interestHref}
            target="_blank"
            rel="noopener noreferrer"
            size="lg"
            data-testid="catalog-project-interest">
            Me interesa
          </Button>
        </div>
      )}
      <div className={styles.small}>
        {project.sources.map(sourceOf).map(({ name, url, readOn }) => (
          <div key={url} data-testid="catalog-project-source">
            Fuente:{' '}
            <a href={url} target="_blank" rel="noopener noreferrer" className={styles.link}>
              {name}
            </a>
            , consultada el {Dates.formatDateInWords(readOn)}.
          </div>
        ))}
        <div>
          ¿Hay un error, o prefieres que el proyecto no aparezca?{' '}
          <a
            href={correctionHref(Env.contactMail, project.code)}
            className={styles.link}
            data-testid="catalog-project-correction">
            Pide una corrección o la baja
          </a>
          .
        </div>
      </div>
    </CatalogPage>
  )
}

export default CatalogProjectDetails
