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
      <span>{counter} Resultados</span>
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

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron cargar los usuarios'
    )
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

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron cargar los usuarios'
    )
    expect(screen.getByRole('alert')).not.toHaveTextContent('al menos 3 caracteres')
    await waitFor(() => expect(screen.queryByText('2 usuarios en la lista')).toBeNull())
    expect(screen.getByText('0 Resultados')).toBeInTheDocument()
  })
})
