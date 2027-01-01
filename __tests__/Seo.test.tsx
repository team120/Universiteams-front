import '@testing-library/jest-dom/extend-expect'
import { existsSync } from 'fs'
import { resolve } from 'path'
import type { Metadata, MetadataRoute } from 'next'
import { render, screen } from '../utils/tests'
import JsonLd from '@/components/Common/JsonLd/JsonLd'
import { catalogPaths } from '../utils/catalog/catalog'

jest.mock('src/app/providers', () => ({ __esModule: true, default: () => null }))

const siteUrl = 'https://qa.universiteams.com'

// Env reads the variables when it's first imported, so each value needs fresh modules
const load = <T extends object>(path: string, url?: string): T => {
  const original = process.env.NEXT_PUBLIC_SITE_URL
  if (url === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
  else process.env.NEXT_PUBLIC_SITE_URL = url
  let loaded: T | undefined
  jest.isolateModules(() => {
    loaded = jest.requireActual<T>(path)
  })
  if (original === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
  else process.env.NEXT_PUBLIC_SITE_URL = original
  return loaded as T
}

const loadSitemap = (url?: string) =>
  load<{ default: () => MetadataRoute.Sitemap }>('../src/app/sitemap', url).default()
const loadRobots = (url?: string) =>
  load<{ default: () => MetadataRoute.Robots }>('../src/app/robots', url).default()
const loadMetadata = (path: string, url?: string) =>
  load<{ metadata: Metadata }>(path, url).metadata

describe('Root metadata', () => {
  it('should build absolute URLs from NEXT_PUBLIC_SITE_URL', () => {
    const { metadataBase } = loadMetadata('../src/app/layout', siteUrl)
    expect(String(metadataBase)).toBe(`${siteUrl}/`)
  })

  it.each([undefined, ''])('should use the production site when the variable is %p', (url) => {
    const { metadataBase } = loadMetadata('../src/app/layout', url)
    expect(String(metadataBase)).toBe('https://www.universiteams.com/')
  })

  it('should have a title template, a description and Open Graph defaults', () => {
    const metadata = loadMetadata('../src/app/layout')
    expect(metadata.title).toEqual({
      template: '%s · Universiteams',
      default: 'Universiteams',
    })
    expect(metadata.description).toBeTruthy()
    expect(metadata.openGraph).toMatchObject({ siteName: 'Universiteams', locale: 'es_AR' })
    expect(metadata.robots).toBeUndefined()
  })
})

describe('robots.txt', () => {
  it('should allow crawling and name the sitemap', () => {
    expect(loadRobots(siteUrl)).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: `${siteUrl}/sitemap.xml`,
    })
  })
})

// The catalog's pages come from dynamic routes, whose metadata depends on the parameter
const catalogRoutes: Record<string, { folder: string; param: string }> = {
  projects: { folder: '/catalog/projects/[slug]', param: 'slug' },
  faculties: { folder: '/catalog/faculties/[faculty]', param: 'faculty' },
  areas: { folder: '/catalog/areas/[area]', param: 'area' },
}
const routeOf = (pathname: string) => {
  const [, kind, value] = /^\/catalog\/(\w+)\/(.+)$/.exec(pathname) ?? []
  if (!kind) {
    return { folder: pathname, metadata: async () => loadMetadata(`../src/app${pathname}/page`) }
  }
  const { folder, param } = catalogRoutes[kind]
  const { generateMetadata } = jest.requireActual<{
    generateMetadata: (props: { params: Promise<Record<string, string>> }) => Promise<Metadata>
  }>(`../src/app${folder}/page`)
  return {
    folder,
    metadata: () => generateMetadata({ params: Promise.resolve({ [param]: value }) }),
  }
}

describe('sitemap.xml', () => {
  it('should list the indexable pages with absolute URLs', () => {
    expect(loadSitemap(siteUrl).map(({ url }) => url)).toEqual([
      `${siteUrl}/about`,
      `${siteUrl}/help`,
      ...catalogPaths.map((path) => `${siteUrl}${path}`),
    ])
  })

  it('should list only pages that exist, are indexable, and name themselves as canonical', async () => {
    for (const { url } of loadSitemap()) {
      const { pathname } = new URL(url)
      const route = routeOf(pathname)
      expect(existsSync(resolve(__dirname, `../src/app${route.folder}/layout.tsx`))).toBe(false)
      const metadata = await route.metadata()
      expect(metadata.robots).toBeUndefined()
      expect(metadata.alternates?.canonical).toBe(pathname)
      expect(metadata.title).toBeTruthy()
      expect(metadata.description).toBeTruthy()
    }
  })
})

describe('Indexable pages', () => {
  // With one above the page, Next.js sends the skeleton and hides the content until JavaScript runs
  it('should have no loading.tsx above them', () => {
    const folders = loadSitemap().map(({ url }) => routeOf(new URL(url).pathname).folder)
    for (const folder of new Set(['', ...folders])) {
      expect(existsSync(resolve(__dirname, `../src/app${folder}/loading.tsx`))).toBe(false)
    }
  })
})

describe('Pages that must not be indexed', () => {
  it.each(['projects', 'users', 'institutions', 'facilities', 'departments'])(
    '/%s should have noindex and the demo banner above its content',
    (segment) => {
      const { metadata, default: SegmentLayout } = jest.requireActual<{
        metadata: Metadata
        default: React.ComponentType<{ children: React.ReactNode }>
      }>(`../src/app/${segment}/layout`)
      expect(metadata.robots).toEqual({ index: false })

      render(
        <SegmentLayout>
          <p>Contenido</p>
        </SegmentLayout>
      )
      const banner = screen.getByRole('region', { name: 'Datos de demostración' })
      expect(banner).toHaveTextContent(/datos de demostración/)
      expect(banner).toHaveAttribute('data-testid', 'demo-banner')
      expect(
        banner.compareDocumentPosition(screen.getByText('Contenido')) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
    }
  )

  it('/account should have noindex', () => {
    expect(loadMetadata('../src/app/account/layout').robots).toEqual({ index: false })
  })
})

describe('JsonLd', () => {
  it('should render the data as a JSON-LD script', () => {
    const data = { '@context': 'https://schema.org', '@type': 'ResearchProject', name: 'Ñandú' }
    const { container } = render(<JsonLd data={data} />)
    const script = container.querySelector('script')
    expect(script).toHaveAttribute('type', 'application/ld+json')
    expect(JSON.parse(script?.innerHTML ?? '')).toEqual(data)
  })

  it('should escape every <, so a value cannot close the script', () => {
    const data = { name: '</script><script>alert(1)</script>' }
    const { container } = render(<JsonLd data={data} />)
    const html = container.querySelector('script')?.innerHTML ?? ''
    expect(html).not.toContain('<')
    expect(html).toContain('\\u003c/script>')
    expect(JSON.parse(html)).toEqual(data)
  })
})
