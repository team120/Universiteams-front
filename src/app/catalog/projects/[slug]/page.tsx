import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CatalogProjectDetails from '@/components/Catalog/CatalogProjectDetails'
import JsonLd from '@/components/Common/JsonLd/JsonLd'
import { catalogProjects, findProject } from '../../../../../utils/catalog/catalog'
import { projectDescription, projectJsonLd } from '../../../../../utils/catalog/seo'

interface ProjectPageProps {
  params: Promise<{ slug: string }>
}

// Only the projects of the catalog: any other answers 404
export const dynamicParams = false
export const generateStaticParams = () => catalogProjects.map(({ slug }) => ({ slug }))

const getProject = async (params: ProjectPageProps['params']) =>
  findProject((await params).slug) ?? notFound()

export const generateMetadata = async ({ params }: ProjectPageProps): Promise<Metadata> => {
  const project = await getProject(params)
  return {
    title: project.title,
    description: projectDescription(project),
    alternates: { canonical: `/catalog/projects/${project.slug}` },
  }
}

const ProjectPage = async ({ params }: ProjectPageProps) => {
  const project = await getProject(params)
  return (
    <>
      <JsonLd data={projectJsonLd(project)} />
      <CatalogProjectDetails project={project} />
    </>
  )
}

export default ProjectPage
