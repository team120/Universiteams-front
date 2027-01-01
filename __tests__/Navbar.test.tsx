import '@testing-library/jest-dom/extend-expect'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, userEvent, waitFor, within } from '../utils/tests'
import Layout from '@/components/Layout/Layout'
import Navbar from '@/components/Layout/Navbar/Navbar'
import { isCurrentLink } from '@/components/Layout/Navbar/navigation'
import { phoneQuery } from '@/components/Layout/phoneQuery'
import useSidebarStore from '@/components/Layout/useSidebarStore'
import { CurrentUserInfo, UserSystemRole } from '@/services/currentUser'

let mockPathname = '/projects'
let mockSearch = ''
jest.mock('next/navigation', () => ({
  ...jest.requireActual('next-router-mock'),
  usePathname: () => mockPathname,
  useSelectedLayoutSegment: () => mockPathname.split('/')[1] || null,
  useSearchParams: () => new URLSearchParams(mockSearch),
}))

let mockIsPhone = false
jest.mock('@mantine/hooks', () => ({
  ...jest.requireActual('@mantine/hooks'),
  useMediaQuery: () => mockIsPhone,
}))

const user1 = {
  id: 1,
  user: 'Juan Rizzo',
  email: 'user1@example.com',
  systemRole: UserSystemRole.USER,
} as CurrentUserInfo
const user2 = {
  id: 2,
  user: 'Camila Villa',
  email: 'user2@example.com',
  systemRole: UserSystemRole.ADMIN,
} as CurrentUserInfo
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

const myProjects =
  '/projects?requestState=Accepted&requestState=Kicked&sortBy=requestEnrollmentCount&inAscendingOrder=false'
const myRequests = '/projects?requestState=Pending&requestState=Rejected'
const favorites = '/projects?isFavorite=true'

const renderWith = (ui: React.ReactNode, user: CurrentUserInfo | null) => {
  mockFetchUserInfo.mockResolvedValue(user)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
}

// The groups of the sidebar, as [heading, [link texts]]
const groupsOf = (nav: HTMLElement) =>
  within(nav)
    .getAllByRole('group')
    .map((group) => [
      within(group).getByRole('heading').textContent,
      within(group)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ])

describe('Navbar', () => {
  beforeEach(() => {
    mockIsPhone = false
    mockPathname = '/projects'
    mockSearch = ''
    useSidebarStore.setState({ opened: false })
    jest.clearAllMocks()
  })

  it('AC1: an admin sees four named groups of links, each with an icon and today’s target', async () => {
    renderWith(<Navbar />, user2)

    const nav = screen.getByRole('navigation', { name: 'Principal' })
    await within(nav).findByRole('link', { name: 'Instituciones' })
    expect(groupsOf(nav)).toEqual([
      ['Mi espacio', ['Mis Proyectos', 'Mis Solicitudes', 'Proyectos Favoritos']],
      ['Explorar', ['Catálogo UTN', 'Proyectos', 'Usuarios']],
      ['Catálogo', ['Instituciones', 'Regionales', 'Departamentos']],
      ['Información', ['Sobre Nosotros', 'Ayuda']],
    ])
    // Test ids for the Playwright suite: one per group and one per link
    expect(within(nav).getAllByTestId('navbar-group')).toHaveLength(4)
    expect(within(nav).getAllByTestId('navbar-item')).toEqual(within(nav).getAllByRole('link'))
    for (const heading of within(nav).getAllByRole('heading')) {
      expect(heading.closest('a')).toBeNull()
    }

    const targets: Record<string, string> = {
      'Mis Proyectos': myProjects,
      'Mis Solicitudes': myRequests,
      'Proyectos Favoritos': favorites,
      'Catálogo UTN': '/catalog',
      Proyectos: '/projects',
      Usuarios: '/users',
      Instituciones: '/institutions',
      Regionales: '/facilities',
      Departamentos: '/departments',
      'Sobre Nosotros': '/about',
      Ayuda: '/help',
    }
    for (const [name, href] of Object.entries(targets)) {
      const link = within(nav).getByRole('link', { name })
      expect(link).toHaveAttribute('href', href)
      const icon = link.querySelector('svg')
      expect(icon).toHaveAttribute('width', '16')
      expect(icon).toHaveAttribute('height', '16')
    }
  })

  it('AC1: the sidebar is 220 px wide at desktop width', async () => {
    renderWith(
      <Layout>
        <p>contenido</p>
      </Layout>,
      user2
    )

    await screen.findByRole('navigation', { name: 'Principal' })
    // Mantine writes the width as a CSS variable, in rem (220 px = 13.75rem)
    const styles = Array.from(document.querySelectorAll('style'))
      .map((style) => style.textContent)
      .join('\n')
    expect(styles).toContain('--app-shell-navbar-width:calc(13.75rem * var(--mantine-scale))')
  })

  describe('AC2: same visibility as today', () => {
    it('a regular user sees no "Catálogo"', async () => {
      renderWith(<Navbar />, user1)

      const nav = screen.getByRole('navigation', { name: 'Principal' })
      await within(nav).findByRole('link', { name: 'Mis Proyectos' })
      expect(groupsOf(nav)).toEqual([
        ['Mi espacio', ['Mis Proyectos', 'Mis Solicitudes', 'Proyectos Favoritos']],
        ['Explorar', ['Catálogo UTN', 'Proyectos', 'Usuarios']],
        ['Información', ['Sobre Nosotros', 'Ayuda']],
      ])
    })

    it('a visitor sees only "Explorar" with "Catálogo UTN" and "Proyectos", and "Información"', async () => {
      renderWith(<Navbar />, null)

      const nav = screen.getByRole('navigation', { name: 'Principal' })
      await waitFor(() => expect(mockFetchUserInfo).toHaveBeenCalled())
      expect(groupsOf(nav)).toEqual([
        ['Explorar', ['Catálogo UTN', 'Proyectos']],
        ['Información', ['Sobre Nosotros', 'Ayuda']],
      ])
    })
  })

  describe('AC3: exactly one link is current, the one whose path and query match', () => {
    const cases: [string, string, string | null][] = [
      ['/projects', '', 'Proyectos'],
      ['/projects', 'generalSearch=cebada&sortBy=name', 'Proyectos'],
      ['/projects', myProjects.split('?')[1], 'Mis Proyectos'],
      ['/projects', 'requestState=Kicked&requestState=Accepted', 'Mis Proyectos'],
      ['/projects', myRequests.split('?')[1], 'Mis Solicitudes'],
      ['/projects', 'isFavorite=true', 'Proyectos Favoritos'],
      ['/projects/12', '', 'Proyectos'],
      ['/catalog', 'status=active', 'Catálogo UTN'],
      ['/catalog/projects/matcsn8652', '', 'Catálogo UTN'],
      ['/users', '', 'Usuarios'],
      ['/users/3', '', 'Usuarios'],
      ['/institutions', '', 'Instituciones'],
      ['/help', '', 'Ayuda'],
      ['/account/profile', '', null],
      ['/projects', 'requestState=Pending', null],
    ]

    it.each(cases)('on %s?%s marks %s', async (pathname, search, current) => {
      mockPathname = pathname
      mockSearch = search
      renderWith(<Navbar />, user2)

      const nav = screen.getByRole('navigation', { name: 'Principal' })
      await within(nav).findByRole('link', { name: 'Instituciones' })
      const marked = within(nav)
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page')
      expect(marked.map((link) => link.textContent)).toEqual(current ? [current] : [])
      if (current) {
        expect(marked[0]).toHaveAttribute('data-active', 'true')
      }
    })

    it('isCurrentLink ignores the order of a repeated filter and the other parameters', () => {
      const params = new URLSearchParams('inAscendingOrder=true&requestState=Kicked')
      params.append('requestState', 'Accepted')
      expect(isCurrentLink(myProjects, '/projects', params)).toBe(true)
      expect(isCurrentLink('/projects', '/projects', params)).toBe(false)
      expect(isCurrentLink('/projects', '/projectsX', new URLSearchParams())).toBe(false)
    })
  })

  it('treats widths below 576 px as a phone, so at 576 px the sidebar shows (the menu button hides from 576 px)', () => {
    expect(phoneQuery).toBe('(max-width: 575.9px)')
  })

  describe('AC4 and AC5: on a 390 px wide screen', () => {
    beforeEach(() => {
      mockIsPhone = true
    })

    const renderLayout = async () => {
      renderWith(
        <Layout>
          <p>contenido</p>
        </Layout>,
        user1
      )
      return screen.findByRole('button', { name: 'Abrir menú' })
    }

    it('AC4: hides the sidebar and opens it as a drawer with the logo, "Cerrar menú" and the groups', async () => {
      const menuButton = await renderLayout()
      expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument()

      await userEvent.click(menuButton)

      const drawer = await screen.findByRole('dialog', { name: 'Menú' })
      expect(within(drawer).getByText('Universiteams')).toBeInTheDocument()
      expect(within(drawer).getByRole('button', { name: 'Cerrar menú' })).toBeInTheDocument()
      const nav = within(drawer).getByRole('navigation', { name: 'Principal' })
      await within(nav).findByRole('link', { name: 'Mis Proyectos' })
      expect(groupsOf(nav).map(([heading]) => heading)).toEqual([
        'Mi espacio',
        'Explorar',
        'Información',
      ])
    })

    it('AC4: closes on "Cerrar menú"', async () => {
      await userEvent.click(await renderLayout())
      const drawer = await screen.findByRole('dialog')

      await userEvent.click(within(drawer).getByRole('button', { name: 'Cerrar menú' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('AC4: closes on Escape', async () => {
      await userEvent.click(await renderLayout())
      await screen.findByRole('dialog')

      await userEvent.keyboard('{Escape}')

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('AC4: closes on a click on the dimmed area', async () => {
      await userEvent.click(await renderLayout())
      await screen.findByRole('dialog')

      const overlay = document.querySelector('.mantine-Drawer-overlay') as HTMLElement
      await userEvent.click(overlay)

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('AC4: closes on following a link', async () => {
      await userEvent.click(await renderLayout())
      const drawer = await screen.findByRole('dialog')

      // jsdom can't load another page
      window.addEventListener('click', (event) => event.preventDefault(), { once: true })
      await userEvent.click(await within(drawer).findByRole('link', { name: 'Usuarios' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('AC5: moves focus into the drawer, keeps it there, and returns it to the menu button', async () => {
      const menuButton = await renderLayout()
      await userEvent.click(menuButton)
      const drawer = await screen.findByRole('dialog')
      await within(drawer).findByRole('link', { name: 'Mis Proyectos' })

      await waitFor(() => expect(drawer).toContainElement(document.activeElement as HTMLElement))
      for (let i = 0; i < 15; i++) {
        await userEvent.tab()
        expect(drawer).toContainElement(document.activeElement as HTMLElement)
      }

      await userEvent.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      await waitFor(() => expect(menuButton).toHaveFocus())
    })

    it('closes the drawer when the screen grows to desktop width', async () => {
      const menuButton = await renderLayout()
      await userEvent.click(menuButton)
      await screen.findByRole('dialog')

      // The media query changes: render again with the desktop value
      mockIsPhone = false
      act(() => useSidebarStore.setState({ opened: true }))

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(useSidebarStore.getState().opened).toBe(false)
      expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
    })
  })
})
