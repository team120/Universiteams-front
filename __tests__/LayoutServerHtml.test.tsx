/** @jest-environment node */
import { renderToString } from 'react-dom/server'
import { MantineProvider } from '@mantine/core'
import ReportBug from '@/components/Help/ReportBug'
import Layout from '@/components/Layout/Layout'

let mockSegments: string[] = []
jest.mock('next/navigation', () => ({
  usePathname: () => `/${mockSegments.join('/')}`,
  useSelectedLayoutSegments: () => mockSegments,
}))
jest.mock('@/components/Layout/Header/Header', () => () => 'top bar')
jest.mock('@/components/Layout/Navbar/Navbar', () => () => 'sidebar')

// The HTML before any JavaScript runs, which is what crawlers read first
const serverHtml = (path: string) => {
  mockSegments = path.split('/').filter(Boolean)
  return renderToString(
    <MantineProvider>
      <Layout>
        <p>Contenido</p>
      </Layout>
    </MantineProvider>
  )
}

describe('Layout in the server HTML', () => {
  it.each(['about', 'help', 'projects', 'projects/12'])(
    'should have the content of the indexable page /%s',
    (path) => {
      const html = serverHtml(path)
      expect(html).toContain('Contenido')
      // They depend on the browser, so rendering them here would break hydration
      expect(html).not.toContain('top bar')
      expect(html).not.toContain('sidebar')
    }
  )

  it.each(['projects/new', 'projects/12/edit', 'account', '_not-found', ''])(
    'should have only the splash on /%s',
    (path) => {
      const html = serverHtml(path)
      expect(html).not.toContain('Contenido')
      expect(html).toContain('Universiteams')
    }
  )
})

describe('Bug report form in the server HTML', () => {
  it('should not be submittable until the app loads, which opens the email', () => {
    const html = renderToString(
      <MantineProvider>
        <ReportBug />
      </MantineProvider>
    )
    expect(html).toMatch(/<button[^>]* type="submit"[^>]* disabled=""/)
  })
})
