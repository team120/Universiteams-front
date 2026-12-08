import React from 'react'
import Link from 'next/link'
import { Button, Card, Skeleton } from '@mantine/core'
import { IconBulb, IconFolder, IconHeart, IconSearch, IconSend } from '@tabler/icons-react'

import ProjectInList from '@/entities/Project/ProjectInList'
import { ProjectsView } from '@/components/Layout/Navbar/navigation'
import EmptyState from '../Common/EmptyState/EmptyState'
import ProjectItem from './ProjectItem'
import styles from './ProjectsList.module.css'

interface ProjectsListProps {
  // undefined while loading
  projects?: ProjectInList[]
  view?: ProjectsView
  // Filters other than the view's own are applied: an empty list isn't an empty view
  hasFilters?: boolean
}

const ExploreButton = () => (
  <Button component={Link} href="/projects" variant="default">
    Explorar proyectos
  </Button>
)

// "Nuevo proyecto" lives in the page header, so the empty states don't repeat it
const emptyStates: Record<ProjectsView, React.ComponentProps<typeof EmptyState>> = {
  all: {
    icon: <IconFolder size={28} stroke={1.5} />,
    title: 'Todavía no hay proyectos',
    description: 'Cuando alguien publique un proyecto, lo verás aquí.',
  },
  mine: {
    icon: <IconBulb size={28} stroke={1.5} />,
    title: 'Todavía no participas en ningún proyecto',
    description: 'Explora los proyectos y solicita unirte a uno, o crea el tuyo.',
    action: <ExploreButton />,
  },
  requests: {
    icon: <IconSend size={28} stroke={1.5} />,
    title: 'No tienes solicitudes',
    description: 'Cuando pidas unirte a un proyecto, verás aquí en qué estado está tu solicitud.',
    action: <ExploreButton />,
  },
  favorites: {
    icon: <IconHeart size={28} stroke={1.5} />,
    title: 'Todavía no guardaste proyectos',
    description: 'Toca el corazón de un proyecto para guardarlo aquí y volver a él cuando quieras.',
    action: <ExploreButton />,
  },
}

const noResults: React.ComponentProps<typeof EmptyState> = {
  icon: <IconSearch size={28} stroke={1.5} />,
  title: 'No se encontraron proyectos',
  description: 'Prueba con otra búsqueda o cambia los filtros para ver más resultados.',
}

const ProjectCardSkeleton = () => (
  <li>
    <Card data-testid="project-card-skeleton">
      <Skeleton height={20} width="70%" />
      <Skeleton height={12} width="40%" mt="sm" />
      <Skeleton height={12} width="90%" mt="md" />
      <Skeleton height={12} width="80%" mt="xs" />
    </Card>
  </li>
)

const ProjectsList = ({ projects, view = 'all', hasFilters = false }: ProjectsListProps) => {
  if (projects === undefined)
    return (
      <ul role="list" aria-busy="true" data-testid="projects-list-loading" className={styles.list}>
        <ProjectCardSkeleton />
        <ProjectCardSkeleton />
        <ProjectCardSkeleton />
      </ul>
    )
  if (projects.length == 0) {
    return <EmptyState {...(hasFilters ? noResults : emptyStates[view])} />
  }

  return (
    // Safari drops the list role from a ul with list-style: none
    <ul role="list" className={styles.list}>
      {projects.map((project) => (
        <li key={project.id}>
          <ProjectItem project={project} />
        </li>
      ))}
    </ul>
  )
}

export default ProjectsList
