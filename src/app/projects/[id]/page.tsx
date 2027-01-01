import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import DemoBanner from '@/components/Common/DemoBanner/DemoBanner'
import JsonLd from '@/components/Common/JsonLd/JsonLd'
import ProjectDetails from '@/components/Project/ProjectDetails'
import ProjectDetailsSkeleton from '@/components/Project/ProjectDetailsSkeleton'
import ScrapedProjectDetails from '@/components/Project/ScrapedProjectDetails'
import { isScraped } from '@/entities/Project/ProjectInList'
import { PublicApi } from '@/services/publicApi'
import { scrapedDescription, scrapedJsonLd } from 'utils/project/scrapedProject'

interface ProjectPageProps {
  // Route params are always strings
  params: Promise<{ id: string }>
}

// Each page is generated on its first visit and again every 5 minutes at most (as often as
// publicDataLifetime; Next.js only reads a literal here)
export const revalidate = 300
export const generateStaticParams = () => []

const loadProject = async ({ params }: ProjectPageProps) => {
  const { id } = await params
  const project = /^[1-9]\d{0,8}$/.test(id) ? await PublicApi.project(Number(id)) : undefined
  return project ?? notFound()
}

export const generateMetadata = async (props: ProjectPageProps): Promise<Metadata> => {
  const project = await loadProject(props)
  if (!isScraped(project)) return { title: project.name }
  return {
    title: project.name,
    description: scrapedDescription(project),
    alternates: { canonical: `/projects/${project.id}` },
    robots: { index: true },
  }
}

const ProjectPage = async (props: ProjectPageProps) => {
  const project = await loadProject(props)
  if (isScraped(project))
    return (
      <>
        <JsonLd data={scrapedJsonLd(project)} />
        <ScrapedProjectDetails project={project} />
      </>
    )
  return (
    <>
      <DemoBanner />
      {/* It reads the URL's query, which only the browser knows here */}
      <Suspense fallback={<ProjectDetailsSkeleton />}>
        <ProjectDetails id={project.id} />
      </Suspense>
    </>
  )
}

export default ProjectPage
