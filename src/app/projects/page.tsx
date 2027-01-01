import React from 'react'
import type { Metadata } from 'next'
import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query'
import DemoBanner from '@/components/Common/DemoBanner/DemoBanner'
import ProjectsBrowser from '@/components/Project/ProjectsBrowser'
import { projectsInput, projectsPerPage } from '@/components/Project/projectFilters'
import {
  PageSearchParams,
  landingMetadata,
  landingPath,
  toUrlParams,
} from '@/components/Project/projectsLanding'
import { ProjectQueryOptions } from '@/services/projects'
import { PublicApi } from '@/services/publicApi'

interface ProjectsPageProps {
  searchParams: Promise<PageSearchParams>
}

export const generateMetadata = async (props: ProjectsPageProps): Promise<Metadata> =>
  landingMetadata(toUrlParams(await props.searchParams))

const ProjectsPage = async (props: ProjectsPageProps) => {
  const params = toUrlParams(await props.searchParams)
  const queryClient = new QueryClient()
  if (landingPath(params)) {
    const input = projectsInput(params, 1)
    // As a visitor sees them. The browser asks again, with the user's session
    queryClient.setQueryData(
      ProjectQueryOptions.projects(1, projectsPerPage, input).queryKey,
      await PublicApi.projects(input)
    )
  }

  return (
    <>
      <DemoBanner>
        Los proyectos con la etiqueta «Fuente pública» son reales: sus datos se tomaron de las
        listas que publica cada universidad. Los demás proyectos, y las personas que aparecen en
        ellos, son ejemplos. Este no es un sitio oficial de ninguna universidad.
      </DemoBanner>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ProjectsBrowser />
      </HydrationBoundary>
    </>
  )
}

export default ProjectsPage
