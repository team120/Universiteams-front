import '@testing-library/jest-dom/extend-expect'
import React from 'react'
import axios from 'axios'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, userEvent, waitFor, within } from '../utils/tests'
import ProjectsBrowser from '@/components/Project/ProjectsBrowser'

let mockSearch = ''
let mockParamsKey = ''
let mockParams = new URLSearchParams('')
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/projects',
  useSearchParams: () => {
    // Stable per search string, like the real hook: a new object each render resets the page
    if (mockParamsKey !== mockSearch) {
      mockParamsKey = mockSearch
      mockParams = new URLSearchParams(mockSearch)
    }
    return mockParams
  },
}))
jest.mock('axios')
jest.mock('@/components/Project/ProjectFilterBar', () => ({
  __esModule: true,
  default: ({ count }: { count?: number }) => (
    <div data-testid="project-filter-bar">{String(count)}</div>
  ),
}))
jest.mock('@/components/Project/ProjectsList', () => ({
  __esModule: true,
  default: ({
    projects,
    hasFilters,
    onClearFilters,
  }: {
    projects?: { id: number }[]
    hasFilters?: boolean
    onClearFilters?: () => void
  }) => (
    <div>
      {projects?.length ?? 0} proyectos en la lista
      <span data-testid="has-filters">{String(hasFilters)}</span>
      <button onClick={onClearFilters}>clear</button>
    </div>
  ),
}))

const mockedGet = axios.get as jest.Mock

const renderPage = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <ProjectsBrowser />
    </QueryClientProvider>
  )
}

const withUser = (isEmailVerified: boolean) => {
  const base = mockedGet.getMockImplementation()!
  mockedGet.mockImplementation((url: string) =>
    url.includes('/auth/me') ? Promise.resolve({ data: { id: 1, isEmailVerified } }) : base(url)
  )
}

describe('ProjectsBrowser', () => {
  beforeEach(() => {
    mockSearch = ''
    mockPush.mockClear()
    mockedGet.mockImplementation((url: string) => {
      if (url.includes('generalSearch=ce') || url.includes('generalSearch=zzzz'))
        return Promise.reject(new Error('Request failed'))
      if (url.includes('/projects')) {
        return Promise.resolve({ data: { projects: [{ id: 1 }, { id: 2 }], projectCount: 2 } })
      }
      return Promise.resolve({ data: [] })
    })
  })

  it('should show an error with the length hint when a short search fails', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const page = (
      <QueryClientProvider client={queryClient}>
        <ProjectsBrowser />
      </QueryClientProvider>
    )
    const { rerender } = render(page)
    expect(await screen.findByText('2 proyectos en la lista')).toBeInTheDocument()

    mockSearch = 'generalSearch=ce'
    rerender(page)

    const state = await screen.findByTestId('error-state')
    expect(state).toHaveTextContent('No se pudieron cargar los proyectos')
    expect(state).toHaveTextContent('La búsqueda debe tener al menos 3 caracteres.')
    expect(within(state).queryByRole('button', { name: 'Reintentar' })).toBeNull()
    await waitFor(() => expect(screen.queryByText('2 proyectos en la lista')).toBeNull())
  })

  it('should show only the neutral error, without the length hint, when a long search fails', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const page = (
      <QueryClientProvider client={queryClient}>
        <ProjectsBrowser />
      </QueryClientProvider>
    )
    const { rerender } = render(page)
    expect(await screen.findByText('2 proyectos en la lista')).toBeInTheDocument()

    mockSearch = 'generalSearch=zzzzqqq'
    rerender(page)

    const state = await screen.findByTestId('error-state')
    expect(state).toHaveTextContent('No se pudieron cargar los proyectos')
    expect(state).toHaveTextContent('Revisa tu conexión y vuelve a intentarlo.')
    expect(state).not.toHaveTextContent('al menos 3 caracteres')
    await waitFor(() => expect(screen.queryByText('2 proyectos en la lista')).toBeNull())
  })

  it('should refetch the projects when "Reintentar" is pressed', async () => {
    let fail = true
    mockedGet.mockImplementation((url: string) => {
      if (url.includes('/projects'))
        return fail
          ? Promise.reject(new Error('Request failed'))
          : Promise.resolve({ data: { projects: [{ id: 1 }], projectCount: 1 } })
      return Promise.resolve({ data: [] })
    })
    renderPage()

    const retry = await screen.findByRole('button', { name: 'Reintentar' })
    fail = false
    await userEvent.click(retry)

    expect(await screen.findByText('1 proyectos en la lista')).toBeInTheDocument()
  })

  it.each([
    ['', 'Proyectos', '2 proyectos de investigación'],
    ['requestState=Accepted&requestState=Kicked', 'Mis proyectos', 'Participas en 2 proyectos'],
    [
      'requestState=Pending&requestState=Rejected',
      'Mis solicitudes',
      '2 solicitudes pendientes o rechazadas',
    ],
    ['isFavorite=true', 'Proyectos favoritos', '2 proyectos guardados'],
  ])('should head the page of "%s" with %s and its count line', async (search, title, line) => {
    mockSearch = search
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(await screen.findByText(line)).toBeInTheDocument()
  })

  it.each([
    ['requestState=Pending&requestState=Rejected', '1 solicitud pendiente o rechazada'],
    ['isFavorite=true', '1 proyecto guardado'],
    ['requestState=Accepted&requestState=Kicked', 'Participas en 1 proyecto'],
    ['', '1 proyecto de investigación'],
  ])('should use the singular for one result in "%s"', async (search, line) => {
    mockSearch = search
    mockedGet.mockImplementation((url: string) =>
      url.includes('/projects')
        ? Promise.resolve({ data: { projects: [{ id: 1 }], projectCount: 1 } })
        : Promise.resolve({ data: [] })
    )
    renderPage()

    expect(await screen.findByText(line)).toBeInTheDocument()
  })

  it("should not show the previous view's count under the new heading while it loads", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const Harness = () => {
      const [, setTick] = React.useState(0)
      return (
        <>
          <button
            onClick={() => {
              mockSearch = 'isFavorite=true'
              setTick(1)
            }}>
            go
          </button>
          <ProjectsBrowser />
        </>
      )
    }
    render(
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>
    )
    expect(await screen.findByText('2 proyectos de investigación')).toBeInTheDocument()

    mockedGet.mockImplementation((url: string) =>
      url.includes('/projects') ? new Promise(() => undefined) : Promise.resolve({ data: [] })
    )
    await userEvent.click(screen.getByRole('button', { name: 'go' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Proyectos favoritos' })
    ).toBeInTheDocument()
    expect(screen.getByTestId('projects-count-skeleton')).toBeInTheDocument()
    expect(screen.queryByText(/proyectos de investigación|proyectos guardados/)).toBeNull()
    expect(screen.queryByText('2 proyectos en la lista')).toBeNull()
  })

  it.each([
    ['generalSearch=redes', '2 resultados'],
    ['university=1&requestState=Accepted&requestState=Kicked', '2 resultados'],
  ])('should word the count as results when "%s" is applied', async (search, line) => {
    mockSearch = search
    renderPage()

    expect(await screen.findByText(line)).toBeInTheDocument()
    expect(screen.queryByText(/de investigación|Participas en/)).toBeNull()
  })

  it.each([
    ['', 'false'],
    ['requestState=Accepted&requestState=Kicked', 'false'],
    ['requestState=Pending&requestState=Rejected', 'false'],
    ['isFavorite=true', 'false'],
    ['requestState=Pending', 'true'],
    ['generalSearch=redes', 'true'],
    ['isFavorite=true&type=Research', 'true'],
  ])('should tell the list the filters of "%s": %s', async (search, expected) => {
    mockSearch = search
    renderPage()

    expect(await screen.findByTestId('has-filters')).toHaveTextContent(expected)
  })

  it('should show a skeleton bar instead of the count while loading', async () => {
    mockedGet.mockImplementation(() => new Promise(() => undefined))
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Proyectos' })).toBeInTheDocument()
    expect(screen.getByTestId('projects-count-skeleton')).toBeInTheDocument()
  })

  it('should offer "Nuevo proyecto" only on Proyectos and Mis proyectos, to a verified user', async () => {
    withUser(true)
    mockSearch = 'requestState=Accepted&requestState=Kicked'
    const { unmount } = renderPage()
    expect(await screen.findByRole('button', { name: 'Nuevo proyecto' })).toBeInTheDocument()
    unmount()

    mockSearch = 'isFavorite=true'
    renderPage()
    await screen.findByText('2 proyectos guardados')
    expect(screen.queryByRole('button', { name: 'Nuevo proyecto' })).toBeNull()
  })

  it('should not offer "Nuevo proyecto" to an unverified user', async () => {
    withUser(false)
    renderPage()

    await screen.findByText('2 proyectos de investigación')
    expect(screen.queryByRole('button', { name: 'Nuevo proyecto' })).toBeNull()
  })

  it('should show 10 per page with the range, and no pager for 10 or fewer', async () => {
    mockedGet.mockImplementation((url: string) =>
      url.includes('/projects')
        ? Promise.resolve({ data: { projects: [{ id: 1 }], projectCount: 25 } })
        : Promise.resolve({ data: [] })
    )
    renderPage()

    expect(await screen.findByText('Mostrando 1–10 de 25')).toBeInTheDocument()
    expect(mockedGet.mock.calls.some(([url]) => String(url).includes('limit=10'))).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    expect(await screen.findByText('Mostrando 11–20 de 25')).toBeInTheDocument()
  })

  it('should not show a pager for 10 results', async () => {
    mockedGet.mockImplementation((url: string) =>
      url.includes('/projects')
        ? Promise.resolve({ data: { projects: [{ id: 1 }], projectCount: 10 } })
        : Promise.resolve({ data: [] })
    )
    renderPage()

    await screen.findByText('10 proyectos de investigación')
    expect(screen.queryByRole('button', { name: 'Página siguiente' })).toBeNull()
    expect(screen.queryByText(/Mostrando/)).toBeNull()
  })

  it('should give the previous and next pagination buttons accessible names', async () => {
    mockedGet.mockImplementation((url: string) =>
      url.includes('/projects')
        ? Promise.resolve({ data: { projects: [{ id: 1 }], projectCount: 100 } })
        : Promise.resolve({ data: [] })
    )
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <ProjectsBrowser />
      </QueryClientProvider>
    )

    expect(await screen.findByRole('button', { name: 'Página anterior' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeInTheDocument()
  })

  it('AC1: shows the filter bar above the list, with the result count', async () => {
    renderPage()

    await screen.findByText('2 proyectos en la lista')
    const bar = screen.getByTestId('project-filter-bar')
    expect(bar).toHaveTextContent('2')
    expect(bar.compareDocumentPosition(screen.getByText('2 proyectos en la lista'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    )
  })

  it('AC4: the empty state\'s "Limpiar filtros" clears the filters and the search, not the view or the sort', async () => {
    mockSearch =
      'isFavorite=true&sortBy=name&generalSearch=redes&university=1&interest=2&type=Formal&user=4'
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'clear' }))

    expect(mockPush).toHaveBeenLastCalledWith('/projects?isFavorite=true&sortBy=name')
  })

  it('AC5: gives the bar no count while the new filters load, not the previous ones', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const Harness = () => {
      const [, setTick] = React.useState(0)
      return (
        <>
          <button
            onClick={() => {
              mockSearch = 'type=Formal'
              setTick(1)
            }}>
            filter
          </button>
          <ProjectsBrowser />
        </>
      )
    }
    render(
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>
    )
    await waitFor(() => expect(screen.getByTestId('project-filter-bar')).toHaveTextContent('2'))

    mockedGet.mockImplementation((url: string) =>
      url.includes('/projects') ? new Promise(() => undefined) : Promise.resolve({ data: [] })
    )
    await userEvent.click(screen.getByRole('button', { name: 'filter' }))

    expect(await screen.findByText('2 proyectos en la lista')).toBeInTheDocument()
    expect(screen.getByTestId('project-filter-bar')).toHaveTextContent('undefined')
  })

  describe('when a new search is slow to answer', () => {
    const renderThenSearch = async () => {
      const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      const page = () => (
        <QueryClientProvider client={queryClient}>
          <ProjectsBrowser />
        </QueryClientProvider>
      )
      const { rerender } = render(page())
      expect(await screen.findByText('2 proyectos en la lista')).toBeInTheDocument()

      mockedGet.mockClear()
      mockedGet.mockImplementation((url: string) =>
        url.includes('/projects') ? new Promise(() => undefined) : Promise.resolve({ data: [] })
      )
      const search = (generalSearch: string) => {
        mockSearch = `generalSearch=${generalSearch}`
        // The fragment matches the render helper's; without it, rerender remounts the page
        rerender(<>{page()}</>)
      }
      search('cam')
      const requestFor = async (generalSearch: string) =>
        waitFor(() => {
          const call = mockedGet.mock.calls.find(([url]) =>
            String(url).includes(`generalSearch=${generalSearch}&`)
          )
          expect(call).toBeDefined()
          return call![1] as { signal: AbortSignal; timeout: number }
        })
      return { search, requestFor }
    }

    it('should show that it is loading, not the previous results', async () => {
      await renderThenSearch()

      expect(await screen.findByTestId('projects-count-skeleton')).toBeInTheDocument()
      expect(screen.queryByText('2 proyectos en la lista')).toBeNull()
      expect(screen.queryByText(/resultados|proyectos de investigación/)).toBeNull()
    })

    it('should cancel its request once another search replaces it', async () => {
      const { search, requestFor } = await renderThenSearch()
      const { signal } = await requestFor('cam')
      expect(signal.aborted).toBe(false)

      search('camara')

      await requestFor('camara')
      expect(signal.aborted).toBe(true)
    })

    it("should not bring the older search's results back when a failed one is retried", async () => {
      const { search } = await renderThenSearch()
      mockedGet.mockImplementation((url: string) =>
        url.includes('/projects')
          ? Promise.reject(new Error('timeout exceeded'))
          : Promise.resolve({ data: [] })
      )
      search('camara')
      const retry = await screen.findByRole('button', { name: 'Reintentar' })

      mockedGet.mockImplementation(() => new Promise(() => undefined))
      await userEvent.click(retry)

      expect(await screen.findByTestId('projects-count-skeleton')).toBeInTheDocument()
      expect(screen.queryByText('2 proyectos en la lista')).toBeNull()
    })

    it('should give up on a request that never answers', async () => {
      const { requestFor } = await renderThenSearch()

      expect((await requestFor('cam')).timeout).toBeGreaterThan(0)
    })
  })
})
