import '@testing-library/jest-dom/extend-expect'
import { renderWithQueryClient, screen, within } from '../utils/tests'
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
  it('should say no projects were found when the list is empty', () => {
    renderWithQueryClient(<ProjectsList projects={[]} />)

    expect(screen.getByText('No se encontraron proyectos')).toBeInTheDocument()
    expect(screen.queryByText('Aún no tienes proyectos')).toBeNull()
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
