import React from 'react'
import { Title } from '@mantine/core'
import type { CatalogFacet } from '../../utils/catalog/catalog'
import CatalogPage from './CatalogPage'
import CatalogProjectList from './CatalogProjectList'
import styles from './Catalog.module.css'

interface CatalogFacetPageProps {
  title: string
  intro: string
  facet: CatalogFacet
}

const sections = [
  { status: 'active', title: 'Proyectos vigentes' },
  { status: 'finished', title: 'Proyectos finalizados' },
]

// A landing page with every project of a faculty or an area, without filters or pages, so
// crawlers reach all of them
const CatalogFacetPage = ({ title, intro, facet }: CatalogFacetPageProps) => (
  <CatalogPage
    title={title}
    intro={intro}
    breadcrumb={[{ text: 'Catálogo de proyectos', href: '/catalog' }]}>
    {sections.map((section) => {
      const projects = facet.projects.filter(({ status }) => status === section.status)
      if (projects.length === 0) return null
      return (
        <section key={section.status} className={styles.section}>
          <Title order={2} className={styles.sectionTitle}>
            {section.title}
          </Title>
          <CatalogProjectList projects={projects} titleOrder={3} />
        </section>
      )
    })}
  </CatalogPage>
)

export default CatalogFacetPage
