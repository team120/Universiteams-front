import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CatalogFacetPage from '@/components/Catalog/CatalogFacetPage'
import { areas } from '../../../../../utils/catalog/catalog'
import type { CatalogFacet } from '../../../../../utils/catalog/catalog'

interface AreaPageProps {
  params: Promise<{ area: string }>
}

// Only the areas of the catalog: any other answers 404
export const dynamicParams = false
export const generateStaticParams = () => areas.map(({ slug }) => ({ area: slug }))

const findArea = async (params: AreaPageProps['params']) => {
  const { area } = await params
  return areas.find(({ slug }) => slug === area) ?? notFound()
}

const titleOf = ({ name }: CatalogFacet) => `Proyectos de investigación en ${name.toLowerCase()}`

const describe = ({ name, projects }: CatalogFacet) => {
  const active = projects.filter(({ status }) => status === 'active').length
  return `${projects.length} proyectos de la UTN del área ${name}, ${active} vigentes, con su facultad, sus fechas y quién los dirige.`
}

export const generateMetadata = async ({ params }: AreaPageProps): Promise<Metadata> => {
  const area = await findArea(params)
  return {
    title: titleOf(area),
    description: describe(area),
    alternates: { canonical: `/catalog/areas/${area.slug}` },
  }
}

const AreaPage = async ({ params }: AreaPageProps) => {
  const area = await findArea(params)
  return <CatalogFacetPage title={titleOf(area)} intro={describe(area)} facet={area} />
}

export default AreaPage
