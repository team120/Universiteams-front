import React from 'react'
import type { Metadata } from 'next'
import CatalogBrowser from '@/components/Catalog/CatalogBrowser'
import CatalogFacetLinks from '@/components/Catalog/CatalogFacetLinks'
import CatalogPage from '@/components/Catalog/CatalogPage'
import { areas, catalogListItems, faculties } from '../../../utils/catalog/catalog'

const description = `${catalogListItems.length} proyectos de investigación y desarrollo de ${faculties.length} facultades regionales de la UTN, para buscar por tema, facultad, área, estado y director.`

export const metadata: Metadata = {
  title: 'Catálogo de proyectos de investigación de la UTN',
  description,
  alternates: { canonical: '/catalog' },
}

const CatalogHomePage = () => (
  <CatalogPage title="Proyectos de investigación de la UTN" intro={description}>
    <CatalogBrowser projects={catalogListItems} />
    <CatalogFacetLinks title="Por facultad" basePath="/catalog/faculties" facets={faculties} />
    <CatalogFacetLinks title="Por área" basePath="/catalog/areas" facets={areas} />
  </CatalogPage>
)

export default CatalogHomePage
