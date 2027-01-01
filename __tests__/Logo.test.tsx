import fs from 'fs'
import path from 'path'
import '@testing-library/jest-dom/extend-expect'
import mockRouter from 'next-router-mock'
import { render, renderWithQueryClient, screen, userEvent } from '../utils/tests'
import Header from '@/components/Layout/Header/Header'
import SplashLogo from '@/components/Common/Loader/SplashLogo'
import HeadIcons from '@/components/Layout/HeadIcons'

jest.mock('next/navigation', () => ({
  ...jest.requireActual('next-router-mock'),
  useSelectedLayoutSegment: () => 'projects',
  usePathname: () => '/projects',
  useSearchParams: () => new URLSearchParams(),
}))

// The header asks for the current user: a visitor here, so no request leaves the test
jest.mock('@/services/currentUser', () => ({
  ...jest.requireActual('@/services/currentUser'),
  CurrentUserQueryOptions: {
    currentUser: () => ({
      queryKey: ['currentUser'],
      queryFn: () => Promise.resolve(null),
      retry: false,
    }),
  },
}))

const file = (name: string) => path.join(__dirname, '..', name)
const read = (name: string) => fs.readFileSync(file(name), 'utf8')

// Width and height of a PNG, from its IHDR chunk
const pngSize = (buffer: Buffer) => [buffer.readUInt32BE(16), buffer.readUInt32BE(20)]

const renderHeader = (showNavAndSearch = false) =>
  renderWithQueryClient(<Header showNavAndSearch={showNavAndSearch} />)

describe('Logo', () => {
  it('AC1: public/logo.svg is the flat U with the cap on an azul tinta rounded square', () => {
    const svg = read('public/logo.svg')
    expect(svg).toContain('viewBox="0 0 64 64"')
    expect(svg).toMatch(/<rect width="64" height="64" rx="\d+" fill="#1F3A68"\s*\/>/)
    // The U, the board of the cap and the tassel
    expect(svg).toContain('#F7F4EE')
    expect(svg).toContain('#A9B9D6')
    expect(svg).toContain('<circle')
    // Flat: no gradients, filters or shadows
    expect(svg).not.toMatch(/Gradient|filter|shadow/i)
  })

  it('AC2: the favicons are regenerated at their sizes and the manifest uses the brand colors', () => {
    const sizes: Record<string, number> = {
      'favicon-16x16.png': 16,
      'favicon-32x32.png': 32,
      'apple-touch-icon.png': 180,
      'android-chrome-192x192.png': 192,
      'android-chrome-512x512.png': 512,
    }
    for (const [name, size] of Object.entries(sizes)) {
      expect(pngSize(fs.readFileSync(file(`public/${name}`)))).toEqual([size, size])
    }
    // favicon.ico holds a 16 px and a 32 px image
    const ico = fs.readFileSync(file('public/favicon.ico'))
    const count = ico.readUInt16LE(4)
    const widths = Array.from({ length: count }, (_, i) => ico[6 + i * 16] || 256)
    expect(widths).toEqual(expect.arrayContaining([16, 32]))

    const manifest = JSON.parse(read('public/site.webmanifest'))
    expect(manifest.theme_color).toBe('#1F3A68')
    expect(manifest.background_color).toBe('#F7F4EE')

    // The root layout and the global error page link them through HeadIcons
    // React hoists <link> elements to the document head
    render(<HeadIcons />)
    const links = Array.from(document.head.querySelectorAll('link')).map((link) => [
      link.getAttribute('rel'),
      link.getAttribute('href'),
    ])
    expect(links).toEqual([
      ['icon', '/favicon.ico'],
      ['icon', '/logo.svg'],
      ['apple-touch-icon', '/apple-touch-icon.png'],
      ['manifest', '/site.webmanifest'],
    ])
  })

  it('AC3: the header shows the 28 px mark and the serif wordmark, and goes to /', async () => {
    mockRouter.setCurrentUrl('/projects')
    renderHeader()

    const home = screen.getByRole('link', { name: 'Universiteams, ir al inicio' })
    const mark = home.querySelector('img')
    expect(mark).toHaveAttribute('src', '/logo.svg')
    expect(mark).toHaveAttribute('width', '28')
    expect(mark).toHaveAttribute('height', '28')

    const wordmark = screen.getByText('Universiteams')
    expect(home).toContainElement(wordmark)
    expect(wordmark).toHaveStyle({ fontWeight: '700', color: 'var(--ut-ink)' })
    expect(wordmark.style.fontFamily).toContain('var(--font-source-serif)')
    expect(read('src/app/fonts.ts')).toMatch(/weight: \[[^\]]*'700'/)

    expect(home).toHaveAttribute('href', '/')
  })

  it('AC4: the splash screen shows the 96 px mark and the wordmark on the paper of the mode', () => {
    const { container } = render(<SplashLogo />)

    const mark = (container as HTMLElement).querySelector('img')
    expect(mark).toHaveAttribute('src', '/logo.svg')
    expect(mark).toHaveAttribute('width', '96')
    expect(mark).not.toHaveStyle({ borderRadius: '50%' })

    const wordmark = screen.getByRole('heading', { level: 1, name: 'Universiteams' })
    expect(wordmark).toHaveStyle({ color: 'var(--ut-ink)', fontWeight: '700' })
    expect(wordmark.style.fontFamily).toContain('var(--font-source-serif)')
    expect(wordmark.style.fontFamily).not.toContain('Roboto')

    const splash = container.firstChild as HTMLElement
    expect(splash).toHaveStyle({ background: 'var(--ut-paper)' })
    expect(splash.style.background).not.toContain('radial-gradient')
  })

  it('AC5: at 390 px the wordmark fits on one line, and it hides below 360 px', () => {
    // jsdom has no layout: check what keeps the row on one line, not the measured widths
    renderHeader(true)
    const home = screen.getByRole('link', { name: 'Universiteams, ir al inicio' })
    expect(home).toHaveStyle({ flexShrink: '0' })
    // The header row doesn't wrap: the search box shrinks instead
    expect(
      (home.closest('.mantine-Group-root') as HTMLElement).style.getPropertyValue('--group-wrap')
    ).toBe('nowrap')
    const search = screen.getByPlaceholderText('Buscar proyectos')
    expect(search.closest('.mantine-TextInput-root')).toHaveStyle({ maxWidth: '100%' })

    const wordmark = screen.getByText('Universiteams')
    expect(wordmark).toHaveStyle({ whiteSpace: 'nowrap' })
    expect(wordmark).toHaveClass('wordmark')
    const css = read('components/Common/Logo/Logo.module.css')
    expect(css).toMatch(/@media \(max-width: 359px\)\s*{\s*\.wordmark\s*{\s*display: none;/)
  })
})
