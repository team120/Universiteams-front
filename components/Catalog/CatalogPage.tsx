import React from 'react'
import Link from 'next/link'
import { Title } from '@mantine/core'
import styles from './Catalog.module.css'

interface CatalogPageProps {
  title: string
  intro?: React.ReactNode
  // The pages above this one, from the catalog down
  breadcrumb?: { text: string; href: string }[]
  children: React.ReactNode
}

// The frame of every catalog page, with the notice that the site isn't the universities'
const CatalogPage = ({ title, intro, breadcrumb = [], children }: CatalogPageProps) => (
  <div className={styles.page} data-testid="catalog-page">
    <header className={styles.header}>
      {breadcrumb.length > 0 && (
        <nav aria-label="Ruta" className={styles.breadcrumb}>
          {breadcrumb.map(({ text, href }, index) => (
            <React.Fragment key={href}>
              {index > 0 && ' › '}
              <Link href={href}>{text}</Link>
            </React.Fragment>
          ))}
        </nav>
      )}
      <Title order={1} className={styles.title}>
        {title}
      </Title>
      {intro && <div className={styles.intro}>{intro}</div>}
    </header>
    {children}
    <footer className={styles.footer} data-testid="catalog-disclaimer">
      Sitio no oficial. Datos tomados de fuentes públicas de cada universidad.
    </footer>
  </div>
)

export default CatalogPage
