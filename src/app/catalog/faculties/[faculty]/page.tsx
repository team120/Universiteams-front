import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CatalogFacetPage from '@/components/Catalog/CatalogFacetPage'
import { faculties } from '../../../../../utils/catalog/catalog'
import type { CatalogFacet } from '../../../../../utils/catalog/catalog'

interface FacultyPageProps {
  params: Promise<{ faculty: string }>
}

// Only the faculties of the catalog: any other answers 404
export const dynamicParams = false
export const generateStaticParams = () => faculties.map(({ slug }) => ({ faculty: slug }))

const findFaculty = async (params: FacultyPageProps['params']) => {
  const { faculty } = await params
  return faculties.find(({ slug }) => slug === faculty) ?? notFound()
}

const describe = ({ name, projects }: CatalogFacet) => {
  const active = projects.filter(({ status }) => status === 'active').length
  return `${projects.length} proyectos de investigación y desarrollo de la UTN Facultad Regional ${name}, ${active} vigentes, con su área, sus fechas y quién los dirige.`
}

export const generateMetadata = async ({ params }: FacultyPageProps): Promise<Metadata> => {
  const faculty = await findFaculty(params)
  return {
    title: `Proyectos de investigación UTN ${faculty.name}`,
    description: describe(faculty),
    alternates: { canonical: `/catalog/faculties/${faculty.slug}` },
  }
}

const FacultyPage = async ({ params }: FacultyPageProps) => {
  const faculty = await findFaculty(params)
  return (
    <CatalogFacetPage
      title={`Proyectos de investigación de la UTN ${faculty.name}`}
      intro={describe(faculty)}
      facet={faculty}
    />
  )
}

export default FacultyPage
