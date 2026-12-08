import '@testing-library/jest-dom/extend-expect'
import fs from 'fs'
import path from 'path'
import React from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import Theme, { cssVariablesResolver } from '../src/app/theme'
import { darkTokens, lightTokens } from '../src/app/tokens'
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants'
import nextConfig from '../next.config'
import StyleGuide from '../components/StyleGuide/StyleGuide'
import StyleGuidePage from '../src/app/dev/style-guide/page.dev'

// jsdom has no ResizeObserver (SegmentedControl measures its indicator) nor matchMedia
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.ResizeObserver = ResizeObserverStub
window.matchMedia =
  window.matchMedia ??
  ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }))

const root = path.join(__dirname, '..')
const SECTIONS = [
  'Color',
  'Tipografía',
  'Espacio y esquinas',
  'Íconos',
  'Botones',
  'Formularios',
  'Insignias y avatares',
  'Pestañas y segmentos',
  'Paginación',
  'Avisos y notificaciones',
  'Diálogos',
  'Estados',
  'Tabla',
]

const filesUnder = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? filesUnder(full) : [full]
  })

const renderThemed = (ui: React.ReactElement) =>
  render(
    <MantineProvider theme={Theme} cssVariablesResolver={cssVariablesResolver} env="test">
      {ui}
      <Notifications />
    </MantineProvider>
  )

// next.config.js as `next dev` or `next build` loads it
const pageExtensionsFor = (phase: string) => nextConfig(phase).pageExtensions ?? []

const swatchValue = (name: string) =>
  within(screen.getByTestId(`style-guide-swatch-${name}`)).getByTestId('style-guide-swatch-value')
    .textContent

describe('Style guide page', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.removeAttribute('data-mantine-color-scheme')
  })

  it('AC1: renders in development, answers 404 in production and is not linked from the app', () => {
    renderThemed(<StyleGuidePage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Sistema de diseño' })).toBeInTheDocument()

    // The page is a .dev.tsx file: a page in `next dev`, left out of production builds
    const routeDir = path.join(root, 'src', 'app', 'dev', 'style-guide')
    expect(fs.readdirSync(routeDir)).toEqual(['page.dev.tsx'])
    expect(pageExtensionsFor(PHASE_DEVELOPMENT_SERVER)).toContain('dev.tsx')
    const production = pageExtensionsFor(PHASE_PRODUCTION_BUILD)
    expect(production).toEqual(expect.arrayContaining(['tsx', 'ts']))
    expect(production).not.toContain('dev.tsx')
    // Keyed on the phase: a build with NODE_ENV=development still leaves the page out
    const original = process.env
    process.env = { ...original, NODE_ENV: 'development' }
    try {
      expect(pageExtensionsFor(PHASE_PRODUCTION_BUILD)).not.toContain('dev.tsx')
    } finally {
      process.env = original
    }

    const sources = [
      ...filesUnder(path.join(root, 'components')),
      ...filesUnder(path.join(root, 'src')).filter((f) => !f.includes(path.join('app', 'dev'))),
    ]
    const linking = sources.filter((f) =>
      /['"`]\/dev\/style-guide/.test(fs.readFileSync(f, 'utf8'))
    )
    expect(linking).toEqual([])
  })

  it('AC2: has every section as an h2 with an anchor in the side index, and every token as a swatch', () => {
    renderThemed(<StyleGuide />)
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual(SECTIONS)

    const index = screen.getByRole('navigation', { name: 'Índice' })
    const links = within(index).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(SECTIONS)
    expect(within(index).getAllByTestId('style-guide-index-link')).toHaveLength(SECTIONS.length)
    links.forEach((link, i) => {
      const id = link.getAttribute('href')?.replace('#', '') ?? ''
      const section = document.getElementById(id)
      expect(section).not.toBeNull()
      expect(within(section as HTMLElement).getByRole('heading', { level: 2 })).toHaveTextContent(
        SECTIONS[i]
      )
    })

    Object.keys(lightTokens).forEach((name) => {
      const swatch = screen.getByTestId(`style-guide-swatch-${name}`)
      expect(swatch).toHaveTextContent(`--ut-${name}`)
    })
  })

  it('AC3: renders the real Mantine components with the theme, with no CSS copied from the design', () => {
    renderThemed(<StyleGuide />)
    expect(screen.getByRole('button', { name: 'Solicitar unirme' })).toHaveClass(
      'mantine-Button-root'
    )
    expect(screen.getByRole('textbox', { name: /Nombre del proyecto/ })).toHaveClass(
      'mantine-Input-input'
    )
    expect(screen.getByRole('table')).toHaveClass('mantine-Table-table')
    // Repeated examples and table cells carry test ids
    const firstRow = screen.getAllByTestId('style-guide-table-row')[0]
    expect(within(firstRow).getByTestId('style-guide-table-acronym')).toHaveTextContent('FRBA')
    expect(within(firstRow).getByTestId('style-guide-table-projects')).toHaveTextContent('52')
    expect(screen.getAllByTestId('style-guide-ink-shade')).toHaveLength(10)
    expect(screen.getAllByTestId('style-guide-specimen').length).toBeGreaterThan(10)
    expect(screen.getAllByTestId('empty-state')).toHaveLength(2)
    expect(screen.getByTestId('error-state')).toBeInTheDocument()

    // The ink scale is read from the theme
    const scale = screen.getByTestId('style-guide-ink-scale')
    Theme.colors?.ink?.forEach((color) => expect(scale).toHaveTextContent(color))

    // No color values or stylesheets of its own: everything comes from the theme and the tokens
    const sources = filesUnder(path.join(root, 'components', 'StyleGuide'))
    sources.forEach((file) => {
      const source = fs.readFileSync(file, 'utf8')
      expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
      expect(source).not.toMatch(/rgba?\(/)
    })
  })

  it('AC4: the mode switch changes the whole page, and the swatches show the current mode', async () => {
    renderThemed(<StyleGuide />)
    expect(swatchValue('paper')).toBe(lightTokens.paper)
    expect(swatchValue('accent-text')).toBe(lightTokens['accent-text'])

    await userEvent.click(screen.getByRole('radio', { name: 'Oscuro' }))
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'dark')
    )
    expect(swatchValue('paper')).toBe(darkTokens.paper)
    expect(swatchValue('accent-text')).toBe(darkTokens['accent-text'])

    await userEvent.click(screen.getByRole('radio', { name: 'Claro' }))
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'light')
    )
    expect(swatchValue('paper')).toBe(lightTokens.paper)
  })

  it('AC5: the demo buttons show both notifications, and the dialog closes with Cancelar, the overlay and Escape', async () => {
    renderThemed(<StyleGuide />)
    await userEvent.click(screen.getByRole('button', { name: 'Notificación de éxito' }))
    expect(await screen.findByText('Solicitud enviada')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Notificación de error' }))
    expect(await screen.findByText('No pudimos enviar la solicitud')).toBeInTheDocument()

    const open = () => userEvent.click(screen.getByRole('button', { name: 'Eliminar proyecto…' }))
    const dialog = () => screen.queryByRole('dialog', { name: '¿Eliminar el proyecto?' })

    await open()
    expect(dialog()).toBeInTheDocument()
    await userEvent.click(within(dialog() as HTMLElement).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(dialog()).not.toBeInTheDocument())

    await open()
    expect(dialog()).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(dialog()).not.toBeInTheDocument())

    await open()
    const overlay = document.querySelector('.mantine-Modal-overlay') as HTMLElement
    expect(overlay).not.toBeNull()
    fireEvent.mouseDown(overlay)
    fireEvent.click(overlay)
    await waitFor(() => expect(dialog()).not.toBeInTheDocument())
  })

  it('AC6: on a 390 px screen the index collapses above the content and nothing scrolls sideways', () => {
    renderThemed(<StyleGuide />)
    const index = screen.getByRole('navigation', { name: 'Índice' })
    const main = screen.getByTestId('style-guide-content')
    // The index comes first, so in one column it sits above the content
    expect(index.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    // One column by default; the side index only from the md breakpoint up
    const css = fs.readFileSync(
      path.join(root, 'components', 'StyleGuide', 'StyleGuide.module.css'),
      'utf8'
    )
    const [base, desktop] = css.split('@media')
    expect(base).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\)/)
    expect(desktop).toMatch(/min-width:\s*\$mantine-breakpoint-md/)
    expect(desktop).toMatch(/grid-template-columns:\s*\S+\s+minmax\(0, 1fr\)/)

    // The table scrolls inside its own container instead of the page
    expect(screen.getByRole('table').closest('[class*="ScrollContainer"]')).not.toBeNull()
  })
})
