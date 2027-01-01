import '@testing-library/jest-dom/extend-expect'
import mockRouter from 'next-router-mock'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, userEvent, waitFor, within } from '../utils/tests'
import Header from '@/components/Layout/Header/Header'
import Layout from '@/components/Layout/Layout'
import Navbar from '@/components/Layout/Navbar/Navbar'
import { AppShell } from '@mantine/core'
import { CurrentUserInfo } from '@/services/currentUser'
import { Account } from '@/services/account'

let mockSegment = 'projects'
jest.mock('next/navigation', () => ({
  ...jest.requireActual('next-router-mock'),
  usePathname: () => '/projects',
  useSelectedLayoutSegment: () => mockSegment,
  useSearchParams: () => new URLSearchParams(),
}))
jest.mock('@/services/account', () => ({ Account: { logout: jest.fn() } }))

let mockIsPhone = false
jest.mock('@mantine/hooks', () => ({
  ...jest.requireActual('@mantine/hooks'),
  useMediaQuery: () => mockIsPhone,
}))

const user1 = { id: 1, user: 'Juan Rizzo', email: 'user1@example.com' } as CurrentUserInfo
const mockFetchUserInfo = jest.fn<Promise<CurrentUserInfo | null>, []>()
jest.mock('@/services/currentUser', () => ({
  ...jest.requireActual('@/services/currentUser'),
  CurrentUserQueryOptions: {
    currentUser: () => ({
      queryKey: ['currentUser'],
      queryFn: () => mockFetchUserInfo(),
      retry: false,
    }),
  },
}))

const renderWith = (ui: React.ReactNode, loggedIn: boolean) => {
  mockFetchUserInfo.mockResolvedValue(loggedIn ? user1 : null)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const result = render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
  return { ...result, queryClient }
}

// The mode Mantine applied (the app's provider saves it in localStorage, see src/app/providers.tsx)
const scheme = () => document.documentElement.getAttribute('data-mantine-color-scheme')

describe('Header', () => {
  beforeEach(() => {
    mockIsPhone = false
    mockSegment = 'projects'
    window.localStorage.clear()
    mockRouter.setCurrentUrl('/projects')
    jest.clearAllMocks()
  })

  it('AC1: shows the logo link, the search and the account area, left to right', async () => {
    renderWith(<Header showNavAndSearch />, true)

    const logo = screen.getByRole('link', { name: 'Universiteams, ir al inicio' })
    expect(logo).toHaveAttribute('href', '/')
    const search = screen.getByPlaceholderText('Buscar proyectos')
    const account = await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' })
    expect(logo.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(search.compareDocumentPosition(account) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it.each([false, true])(
    'has no search in the catalog, which has its own (phone: %p)',
    async (isPhone) => {
      mockIsPhone = isPhone
      mockSegment = 'catalog'
      renderWith(<Header showNavAndSearch />, true)

      await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' })
      expect(screen.queryByPlaceholderText('Buscar proyectos')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Buscar' })).not.toBeInTheDocument()
    }
  )

  describe('AC2: a logged-in user', () => {
    it('opens a menu from an initials avatar with the name', async () => {
      renderWith(<Header showNavAndSearch />, true)

      const button = await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' })
      expect(within(button).getByText('JR')).toBeInTheDocument()
      expect(within(button).getByText('Juan Rizzo')).toBeInTheDocument()
      await userEvent.click(button)

      const menu = await screen.findByRole('menu')
      expect(within(menu).getByText('Juan Rizzo')).toBeInTheDocument()
      expect(within(menu).getByRole('menuitem', { name: 'Editar Perfil' })).toHaveAttribute(
        'href',
        '/account/profile'
      )
      expect(within(menu).getByRole('menuitem', { name: 'Cerrar Sesión' })).toBeInTheDocument()
      expect(within(menu).getByLabelText('Claro')).toBeChecked()
    })

    it('switches and saves the appearance at once', async () => {
      renderWith(<Header showNavAndSearch />, true)
      await userEvent.click(await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' }))

      await userEvent.click(await screen.findByText('Oscuro'))

      expect(screen.getByLabelText('Oscuro')).toBeChecked()
      expect(scheme()).toBe('dark')
    })

    it('logs out, clears the cached user and goes to the login page', async () => {
      const { queryClient } = renderWith(<Header showNavAndSearch />, true)
      ;(Account.logout as jest.Mock).mockImplementation(async () => {
        mockFetchUserInfo.mockRejectedValue(
          Object.assign(new Error('Request failed with status code 401'), {
            isAxiosError: true,
            response: { status: 401 },
          })
        )
      })

      await userEvent.click(await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' }))
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar Sesión' }))

      await waitFor(() => expect(mockRouter.asPath).toBe('/account/login'))
      await waitFor(() => expect(queryClient.getQueryState(['currentUser'])?.status).toBe('error'))
      expect(queryClient.getQueryData(['currentUser'])).toBeUndefined()
      expect(await screen.findByRole('link', { name: 'Iniciar Sesión' })).toBeInTheDocument()
    })

    it('shows the logout error notification when logging out fails', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined)
      const { Notifications } = await import('@mantine/notifications')
      renderWith(
        <>
          <Notifications />
          <Header showNavAndSearch />
        </>,
        true
      )
      ;(Account.logout as jest.Mock).mockRejectedValue(new Error('boom'))

      await userEvent.click(await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' }))
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar Sesión' }))

      expect(await screen.findByText('No se pudo cerrar sesión. Intente mas tarde.')).toBeVisible()
      expect(mockRouter.asPath).toBe('/projects')
    })

    it('closes the menu on a click outside', async () => {
      renderWith(<Header showNavAndSearch />, true)
      await userEvent.click(await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' }))
      expect(await screen.findByRole('menu')).toBeInTheDocument()

      await userEvent.click(document.body)

      await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    })

    it('closes the menu on Escape', async () => {
      renderWith(<Header showNavAndSearch />, true)
      await userEvent.click(await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' }))
      expect(await screen.findByRole('menu')).toBeInTheDocument()

      await userEvent.keyboard('{Escape}')

      await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    })
  })

  it('AC3: a visitor sees the login and register links and the dark mode button', async () => {
    renderWith(<Header showNavAndSearch />, false)

    expect(await screen.findByRole('link', { name: 'Iniciar Sesión' })).toHaveAttribute(
      'href',
      '/account/login'
    )
    expect(screen.getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute(
      'href',
      '/account/register'
    )
    const toggle = screen.getByRole('button', { name: 'Modo oscuro' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(scheme()).toBe('dark')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(scheme()).toBe('light')
  })

  it('AC4: the sidebar has no user card, email or login link', async () => {
    renderWith(
      <AppShell>
        <Navbar />
      </AppShell>,
      true
    )

    expect(await screen.findByText('Mis Proyectos')).toBeInTheDocument()
    expect(screen.queryByText('Juan Rizzo')).not.toBeInTheDocument()
    expect(screen.queryByText('user1@example.com')).not.toBeInTheDocument()
    expect(screen.queryByText('Editar Perfil')).not.toBeInTheDocument()
    expect(screen.queryByText('Cerrar Sesión')).not.toBeInTheDocument()
  })

  it('AC4: the sidebar of a visitor has no "Iniciar Sesión"', async () => {
    renderWith(
      <AppShell>
        <Navbar />
      </AppShell>,
      false
    )

    expect(await screen.findByText('Proyectos')).toBeInTheDocument()
    expect(screen.queryByText('Iniciar Sesión')).not.toBeInTheDocument()
  })

  it('AC5: a logged-in user has no theme button in the bar, and mod+J still toggles', async () => {
    mockFetchUserInfo.mockResolvedValue(user1)
    renderWith(
      <Layout>
        <p>contenido</p>
      </Layout>,
      true
    )

    await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' })
    expect(screen.queryByRole('button', { name: 'Modo oscuro' })).not.toBeInTheDocument()

    await userEvent.keyboard('{Control>}j{/Control}')

    await waitFor(() => expect(scheme()).toBe('dark'))
  })

  describe('AC6: on a phone', () => {
    beforeEach(() => {
      mockIsPhone = true
    })

    it('shows the menu button, the logo, a search button and the avatar alone', async () => {
      renderWith(<Header showNavAndSearch />, true)

      const account = await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' })
      expect(within(account).getByText('JR')).toBeInTheDocument()
      expect(within(account).queryByText('Juan Rizzo')).not.toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Universiteams, ir al inicio' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Buscar' })).toBeInTheDocument()
      expect(screen.getByPlaceholderText('Buscar proyectos')).not.toBeVisible()
      await userEvent.click(account)
      expect(await screen.findByRole('menuitem', { name: 'Cerrar Sesión' })).toBeInTheDocument()
    })

    it('gives the menu items touch targets of at least 44 px', async () => {
      renderWith(<Header showNavAndSearch />, true)
      await userEvent.click(await screen.findByRole('button', { name: 'Cuenta de Juan Rizzo' }))

      for (const name of ['Editar Perfil', 'Cerrar Sesión']) {
        expect(await screen.findByRole('menuitem', { name })).toHaveStyle({ minHeight: '44px' })
      }
    })

    it('opens the search at full width and closes it with the button or Escape', async () => {
      renderWith(<Header showNavAndSearch />, true)
      await userEvent.click(await screen.findByRole('button', { name: 'Buscar' }))

      expect(screen.getByPlaceholderText('Buscar proyectos')).toBeVisible()
      await userEvent.click(screen.getByRole('button', { name: 'Cerrar búsqueda' }))
      expect(screen.getByPlaceholderText('Buscar proyectos')).not.toBeVisible()

      await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
      await userEvent.keyboard('{Escape}')
      expect(screen.getByPlaceholderText('Buscar proyectos')).not.toBeVisible()
    })

    it('keeps a search typed just before closing the search box', async () => {
      renderWith(<Header showNavAndSearch />, true)
      await userEvent.click(await screen.findByRole('button', { name: 'Buscar' }))

      await userEvent.type(screen.getByPlaceholderText('Buscar proyectos'), 'cebada')
      await userEvent.click(screen.getByRole('button', { name: 'Cerrar búsqueda' }))

      // The 400 ms debounce still runs after the box is hidden
      await waitFor(() => expect(mockRouter.asPath).toContain('generalSearch=cebada'), {
        timeout: 1500,
      })
      await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
      expect(screen.getByPlaceholderText('Buscar proyectos')).toHaveValue('cebada')
    })

    it('shows "Iniciar Sesión" and the dark mode button to a visitor, without "Crear cuenta"', async () => {
      renderWith(<Header showNavAndSearch />, false)

      expect(await screen.findByRole('link', { name: 'Iniciar Sesión' })).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'Crear cuenta' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Modo oscuro' })).toBeInTheDocument()
      // Mark only, so the row fits at 390 px; the link keeps its name
      expect(screen.queryByText('Universiteams')).not.toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Universiteams, ir al inicio' })).toBeInTheDocument()
    })
  })

  it('starts with the search closed after the viewport grows and shrinks again', async () => {
    mockIsPhone = true
    const { rerender, queryClient } = renderWith(<Header showNavAndSearch />, true)
    const tree = () => (
      <QueryClientProvider client={queryClient}>
        <Header showNavAndSearch />
      </QueryClientProvider>
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Buscar' }))
    expect(screen.getByRole('button', { name: 'Cerrar búsqueda' })).toBeInTheDocument()

    mockIsPhone = false
    rerender(tree())
    mockIsPhone = true
    rerender(tree())

    expect(await screen.findByRole('button', { name: 'Buscar' })).toBeInTheDocument()
  })

  it('AC7: pages without navigation show only the logo', async () => {
    renderWith(<Header showNavAndSearch={false} />, true)

    expect(screen.getByRole('link', { name: 'Universiteams, ir al inicio' })).toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Buscar proyectos')).not.toBeInTheDocument()
    await waitFor(() => expect(mockFetchUserInfo).not.toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: /Cuenta de/ })).not.toBeInTheDocument()
  })
})
