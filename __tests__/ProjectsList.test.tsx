import '@testing-library/jest-dom/extend-expect'
import { renderWithQueryClient, screen, userEvent, within } from '../utils/tests'
import ProjectInList from '@/entities/Project/ProjectInList'
import ProjectsList from '@/components/Project/ProjectsList'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/projects',
  useSearchParams: () => new URLSearchParams(),
}))
jest.mock('@react-pdf/renderer', () => ({ PDFDownloadLink: () => null }))
jest.mock('@/components/Project/ProjectPDF', () => () => null)

describe('ProjectsList', () => {
  it('should show three busy card skeletons while loading', () => {
    renderWithQueryClient(<ProjectsList projects={undefined} />)

    const list = screen.getByTestId('projects-list-loading')
    expect(list).toHaveAttribute('aria-busy', 'true')
    expect(within(list).getAllByTestId('project-card-skeleton')).toHaveLength(3)
  })

  it.each([
    ['all', 'Todavía no hay proyectos', 'Cuando alguien publique un proyecto, lo verás aquí.', []],
    [
      'mine',
      'Todavía no participas en ningún proyecto',
      'Explora los proyectos y solicita unirte a uno, o crea el tuyo.',
      ['Explorar proyectos'],
    ],
    [
      'requests',
      'No tienes solicitudes',
      'Cuando pidas unirte a un proyecto, verás aquí en qué estado está tu solicitud.',
      ['Explorar proyectos'],
    ],
    [
      'favorites',
      'Todavía no guardaste proyectos',
      'Toca el corazón de un proyecto para guardarlo aquí y volver a él cuando quieras.',
      ['Explorar proyectos'],
    ],
  ] as const)('should show the empty state of the %s view', (view, title, text, actions) => {
    renderWithQueryClient(<ProjectsList projects={[]} view={view} />)

    const state = screen.getByTestId('empty-state')
    expect(within(state).getByRole('heading', { name: title })).toBeInTheDocument()
    expect(within(state).getByText(text)).toBeInTheDocument()
    expect(
      Array.from(state.querySelectorAll('a, button')).map((element) => element.textContent)
    ).toEqual(actions)
  })

  it('AC4: should show the no-results state, with "Limpiar filtros", when filters match nothing', async () => {
    const onClearFilters = jest.fn()
    renderWithQueryClient(
      <ProjectsList projects={[]} view="favorites" hasFilters onClearFilters={onClearFilters} />
    )

    const state = screen.getByTestId('empty-state')
    expect(
      within(state).getByRole('heading', { name: 'No hay proyectos con esos filtros' })
    ).toBeInTheDocument()
    expect(
      within(state).getByText('Prueba quitar alguno o buscar con otras palabras.')
    ).toBeInTheDocument()
    expect(state.querySelector('.tabler-icon-filter')).not.toBeNull()
    expect(screen.queryByText('Todavía no guardaste proyectos')).toBeNull()

    await userEvent.click(within(state).getByRole('button', { name: 'Limpiar filtros' }))
    expect(onClearFilters).toHaveBeenCalledTimes(1)
  })

  it('should keep the list role, which Safari drops from a ul without list-style', () => {
    const project = (id: number, name: string) =>
      ({
        id,
        name,
        type: 'Formal',
        creationDate: '2024-03-15',
        userCount: 0,
        favoriteCount: 0,
        researchDepartments: [],
        interests: [],
        enrollments: [],
      }) as unknown as ProjectInList

    renderWithQueryClient(
      <ProjectsList projects={[project(1, 'Proyecto A'), project(2, 'Proyecto B')]} />
    )

    const list = screen.getByRole('list')
    expect(list).toHaveAttribute('role', 'list')
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByTestId('project-card')).toHaveTextContent('Proyecto A')
  })
})
