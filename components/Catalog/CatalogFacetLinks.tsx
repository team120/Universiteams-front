import React from 'react'
import Link from 'next/link'
import { Title } from '@mantine/core'
import type { CatalogFacet } from '../../utils/catalog/catalog'
import styles from './Catalog.module.css'

interface CatalogFacetLinksProps {
  title: string
  basePath: string
  facets: CatalogFacet[]
}

const CatalogFacetLinks = ({ title, basePath, facets }: CatalogFacetLinksProps) => (
  <section className={styles.section}>
    <Title order={2} className={styles.sectionTitle}>
      {title}
    </Title>
    <ul role="list" className={styles.facets}>
      {facets.map(({ slug, name, projects }) => (
        <li key={slug}>
          <Link href={`${basePath}/${slug}`} prefetch={false} data-testid="catalog-facet-link">
            {name} <span className={styles.count}>{projects.length}</span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
)

export default CatalogFacetLinks
