import '@testing-library/jest-dom/extend-expect'
import { useSyncExternalStore } from 'react'
import { act, render, screen, userEvent, waitFor, within } from '../utils/tests'
import CatalogBrowser from '@/components/Catalog/CatalogBrowser'
import type { CatalogListItem } from '../utils/catalog/filters'

// Next.js updates useSearchParams when the History API changes the URL
const mockListeners = new Set<() => void>()
const mockSubscribe = (listener: () => void) => {
  mockListeners.add(listener)
  return () => mockListeners.delete(listener)
}
jest.mock('next/navigation', () => ({
  useSearchParams: () =>
    new URLSearchParams(useSyncExternalStore(mockSubscribe, () => window.location.search)),
}))

const realReplaceState = window.history.replaceState.bind(window.history)
const goTo = (url: string) => {
  realReplaceState(null, '', url)
  mockListeners.forEach((listener) => listener())
}

const ceramics: CatalogListItem = {
  slug: 'matcsn8652',
  code: 'MATCSN8652',
  title: 'Valorización de cenizas',
  director: 'Gisela Pelozo',
  faculty: 'San Nicolás',
  area: 'Materiales',
  startYear: 2023,
  endYear: 2027,
  status: 'active',
}
const robots: CatalogListItem = {
  slug: 'cceccb1',
  code: 'CCECCB1',
  title: 'Robots móviles',
  director: 'Juan Giribet',
  coDirector: 'María Ávalos',
  faculty: 'Córdoba',
  area: 'Energía',
  startYear: 2022,
  endYear: 2025,
  status: 'finished',
}

const titles = () => screen.getAllByTestId('catalog-card-title').map((link) => link.textContent)
const choose = async (select: string, option: string) => {
  await userEvent.click(screen.getByRole('combobox', { name: select }))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

describe('Catalog list', () => {
  beforeEach(() => {
    window.history.replaceState = (_data, _unused, url) => goTo(String(url))
    goTo('/catalog')
  })
  afterAll(() => {
    window.history.replaceState = realReplaceState
  })

  it('should show what each project is, and link to its page', () => {
    render(<CatalogBrowser projects={[ceramics, robots]} />)

    expect(screen.getByRole('status')).toHaveTextContent('2 proyectos')
    const [first, second] = screen.getAllByTestId('catalog-card')
    expect(within(first).getByRole('link', { name: ceramics.title })).toHaveAttribute(
      'href',
      '/catalog/projects/matcsn8652'
    )
    expect(first).toHaveTextContent('VigenteUTN San NicolásMateriales2023–2027')
    expect(first).toHaveTextContent('Dirección: Gisela Pelozo')
    expect(second).toHaveTextContent('Finalizado')
    expect(second).toHaveTextContent('Dirección: Juan Giribet, María Ávalos')
  })

  it.each([
    ['Facultad', 'Córdoba', 'faculty=cordoba'],
    ['Área', 'Energía', 'area=energia'],
    ['Estado', 'Finalizado', 'status=finished'],
    ['Año de inicio', '2022', 'year=2022'],
  ])('should filter by %s and keep it in the URL', async (select, option, query) => {
    render(<CatalogBrowser projects={[ceramics, robots]} />)
    await choose(select, option)

    await waitFor(() => expect(titles()).toEqual([robots.title]))
    expect(screen.getByRole('status')).toHaveTextContent('1 proyecto')
    expect(window.location.search).toBe(`?${query}`)

    await userEvent.click(screen.getByRole('button', { name: `Quitar filtro: ${select}` }))
    await waitFor(() => expect(titles()).toHaveLength(2))
    expect(window.location.search).toBe('')
  })

  it.each(['CENIZAS', 'pelozo valorizacion', 'matcsn8652', 'MATCSN0008652', 'nicolas'])(
    'should find a project by "%s"',
    async (text) => {
      render(<CatalogBrowser projects={[ceramics, robots]} />)
      await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar' }), text)

      expect(titles()).toEqual([ceramics.title])
      await waitFor(() => expect(new URLSearchParams(window.location.search).get('q')).toBe(text))
      expect(screen.getByRole('searchbox')).toHaveValue(text)
    }
  )

  it('should start with the search and the filters of the URL, and follow it', () => {
    goTo('/catalog?q=giribet&status=finished')
    render(<CatalogBrowser projects={[ceramics, robots]} />)
    expect(screen.getByRole('searchbox')).toHaveValue('giribet')
    expect(screen.getByRole('combobox', { name: 'Estado' })).toHaveValue('Finalizado')
    expect(titles()).toEqual([robots.title])

    // The sidebar's link to the catalog, without filters
    act(() => goTo('/catalog'))
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(titles()).toHaveLength(2)
  })

  it('should ignore a filter value that is not an option', () => {
    goTo('/catalog?faculty=otra&page=-3')
    render(<CatalogBrowser projects={[ceramics, robots]} />)
    expect(titles()).toHaveLength(2)
  })

  it('should say when nothing matches, and offer to clear everything', async () => {
    goTo('/catalog?status=finished&q=cenizas')
    render(<CatalogBrowser projects={[ceramics, robots]} />)
    expect(screen.getByTestId('empty-state')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }))
    await waitFor(() => expect(titles()).toHaveLength(2))
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(window.location.search).toBe('')
  })

  it('should show 20 projects per page, and go back to the first one when a filter changes', async () => {
    const many = Array.from({ length: 45 }, (_, index) => ({
      ...ceramics,
      slug: `p${index}`,
      title: `Proyecto ${index}`,
    }))
    render(<CatalogBrowser projects={many} />)
    expect(titles()).toHaveLength(20)

    await userEvent.click(screen.getByRole('button', { name: '3' }))
    await waitFor(() => expect(titles()).toHaveLength(5))
    expect(window.location.search).toBe('?page=3')
    // The keyboard goes on from the new projects
    await userEvent.tab()
    expect(screen.getAllByTestId('catalog-card-title')[0]).toHaveFocus()

    await choose('Estado', 'Vigente')
    await waitFor(() => expect(titles()[0]).toBe('Proyecto 0'))
    expect(window.location.search).toBe('?status=active')
  })
})
