import React from 'react'
import Link from 'next/link'
import { Card, Title } from '@mantine/core'
import { CatalogListItem, statusLabels } from '../../utils/catalog/filters'
import styles from './Catalog.module.css'

interface CatalogProjectListProps {
  projects: CatalogListItem[]
  // Heading level of the projects' titles
  titleOrder?: 2 | 3
  ref?: React.Ref<HTMLUListElement>
}

const CatalogProjectList = ({ projects, titleOrder = 2, ref }: CatalogProjectListProps) => (
  <ul ref={ref} role="list" tabIndex={ref ? -1 : undefined} className={styles.list}>
    {projects.map((project) => (
      <li key={project.slug}>
        <Card component="article" className={styles.card} data-testid="catalog-card">
          <Title order={titleOrder} className={styles.cardTitle}>
            {/* No prefetch: there are hundreds of these links */}
            <Link
              href={`/catalog/projects/${project.slug}`}
              prefetch={false}
              className={styles.cardLink}
              data-testid="catalog-card-title">
              {project.title}
            </Link>
          </Title>
          <div className={styles.meta} data-testid="catalog-card-meta">
            <span className={styles.badge} data-status={project.status}>
              {statusLabels[project.status]}
            </span>
            <span>UTN {project.faculty}</span>
            <span className={styles.dot}>{project.area}</span>
            <span className={styles.dot}>
              {project.startYear}–{project.endYear}
            </span>
          </div>
          <div className={styles.meta} data-testid="catalog-card-director">
            Dirección: {[project.director, project.coDirector].filter(Boolean).join(', ')}
          </div>
        </Card>
      </li>
    ))}
  </ul>
)

export default CatalogProjectList
