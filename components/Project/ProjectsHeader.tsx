import React from 'react'
import { Skeleton, Text, Title } from '@mantine/core'

import { ProjectsView } from '@/components/Layout/Navbar/navigation'
import NewProjectButton from './NewProjectButton'
import styles from './ProjectsHeader.module.css'

interface ProjectsHeaderProps {
  view: ProjectsView
  // undefined while loading or after an error
  count?: number
  isLoading: boolean
  // A search or filter is applied: the count is of the results, not of the view
  hasFilters?: boolean
  canCreate: boolean
}

const titles: Record<ProjectsView, string> = {
  all: 'Proyectos',
  mine: 'Mis proyectos',
  requests: 'Mis solicitudes',
  favorites: 'Proyectos favoritos',
}

const countLine = (view: ProjectsView, count: number, hasFilters: boolean) => {
  const one = count === 1
  if (hasFilters) return `${count} ${one ? 'resultado' : 'resultados'}`
  switch (view) {
    case 'mine':
      return `Participas en ${count} ${one ? 'proyecto' : 'proyectos'}`
    case 'requests':
      return one
        ? '1 solicitud pendiente o rechazada'
        : `${count} solicitudes pendientes o rechazadas`
    case 'favorites':
      return `${count} ${one ? 'proyecto guardado' : 'proyectos guardados'}`
    default:
      return `${count} ${one ? 'proyecto' : 'proyectos'} de investigación`
  }
}

const ProjectsHeader = ({
  view,
  count,
  isLoading,
  hasFilters = false,
  canCreate,
}: ProjectsHeaderProps) => (
  <header className={styles.header}>
    <div>
      <Title order={1} className={styles.title}>
        {titles[view]}
      </Title>
      {isLoading ? (
        <Skeleton data-testid="projects-count-skeleton" height={14} width={160} mt={8} />
      ) : (
        count !== undefined && (
          <Text c="dimmed" mt={4}>
            {countLine(view, count, hasFilters)}
          </Text>
        )
      )}
    </div>
    {canCreate && (view === 'all' || view === 'mine') && <NewProjectButton />}
  </header>
)

export default ProjectsHeader
