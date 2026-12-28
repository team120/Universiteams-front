import '@testing-library/jest-dom/extend-expect'
import axios from 'axios'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '../utils/tests'
import UsersPage from 'src/app/users/page'

let mockSearch = ''
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/users',
  useSearchParams: () => new URLSearchParams(mockSearch),
}))
jest.mock('axios')
jest.mock('@/components/Common/Filter/Filter', () => ({
  __esModule: true,
  default: ({ counter, children }: { counter: number; children: React.ReactNode }) => (
    <div>
      <span>{String(counter)} Resultados</span>
      {children}
    </div>
  ),
}))
jest.mock('@/components/User/UserFilterContent', () => () => null)
jest.mock('@/components/User/UserList', () => ({
  __esModule: true,
  default: ({ users }: { users?: { id: number }[] }) => (
    <div>{users?.length ?? 0} usuarios en la lista</div>
  ),
}))

const mockedGet = axios.get as jest.Mock

const renderPage = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const page = (
    <QueryClientProvider client={queryClient}>
      <UsersPage />
    </QueryClientProvider>
  )
  const { rerender } = render(page)
  return { rerender: () => rerender(page) }
}

describe('UsersPage', () => {
  beforeEach(() => {
    mockSearch = ''
    mockedGet.mockImplementation((url: string) => {
      if (url.includes('generalSearch=ce') || url.includes('generalSearch=zzzz'))
        return Promise.reject(new Error('Request failed'))
      if (url.includes('/users')) {
        return Promise.resolve({ data: { users: [{ id: 1 }, { id: 2 }], usersCount: 2 } })
      }
      return Promise.resolve({ data: [] })
    })
  })

  it('should show an error with the length hint when a short search fails', async () => {
    const { rerender } = renderPage()
    expect(await screen.findByText('2 usuarios en la lista')).toBeInTheDocument()

    mockSearch = 'generalSearch=ce'
    rerender()

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar los usuarios')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'La búsqueda debe tener al menos 3 caracteres.'
    )
    await waitFor(() => expect(screen.queryByText('2 usuarios en la lista')).toBeNull())
    expect(screen.getByText('0 Resultados')).toBeInTheDocument()
  })

  it('should show only the neutral error, without the length hint, when a long search fails', async () => {
    const { rerender } = renderPage()
    expect(await screen.findByText('2 usuarios en la lista')).toBeInTheDocument()

    mockSearch = 'generalSearch=zzzzqqq'
    rerender()

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar los usuarios')
    expect(screen.getByRole('alert')).not.toHaveTextContent('al menos 3 caracteres')
    await waitFor(() => expect(screen.queryByText('2 usuarios en la lista')).toBeNull())
    expect(screen.getByText('0 Resultados')).toBeInTheDocument()
  })

  describe('when a new search is slow to answer', () => {
    const renderThenSearch = async () => {
      const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      const page = () => (
        <QueryClientProvider client={queryClient}>
          <UsersPage />
        </QueryClientProvider>
      )
      const { rerender } = render(page())
      expect(await screen.findByText('2 usuarios en la lista')).toBeInTheDocument()

      mockedGet.mockClear()
      mockedGet.mockImplementation((url: string) =>
        url.includes('/users') ? new Promise(() => undefined) : Promise.resolve({ data: [] })
      )
      const search = (generalSearch: string, filters = '') => {
        mockSearch = `generalSearch=${generalSearch}${filters}`
        // The fragment matches the render helper's; without it, rerender remounts the page
        rerender(<>{page()}</>)
      }
      search('cam')
      return { search }
    }

    it('should show no previous users or count', async () => {
      await renderThenSearch()

      await waitFor(() => expect(screen.queryByText('2 usuarios en la lista')).toBeNull())
      expect(screen.queryByText(/\d+ Resultados/)).toBeNull()
    })

    it("should not bring the older search's users back when a failed one gets a filter", async () => {
      const { search } = await renderThenSearch()
      mockedGet.mockImplementation((url: string) =>
        url.includes('/users')
          ? Promise.reject(new Error('timeout exceeded'))
          : Promise.resolve({ data: [] })
      )
      search('camara')
      expect(await screen.findByRole('alert')).toBeInTheDocument()

      mockedGet.mockImplementation(() => new Promise(() => undefined))
      search('camara', '&university=1')

      await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
      expect(screen.queryByText('2 usuarios en la lista')).toBeNull()
      expect(screen.queryByText(/\d+ Resultados/)).toBeNull()
    })

    it('should limit its wait, and cancel its request once another search replaces it', async () => {
      const { search } = await renderThenSearch()
      const [, config] = await waitFor(() => {
        const call = mockedGet.mock.calls.find(([url]) =>
          String(url).includes('generalSearch=cam&')
        )
        expect(call).toBeDefined()
        return call!
      })
      expect(config.timeout).toBeGreaterThan(0)
      expect(config.signal.aborted).toBe(false)

      search('camila')

      await waitFor(() => expect(config.signal.aborted).toBe(true))
    })
  })
})
