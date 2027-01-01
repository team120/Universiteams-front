import '@testing-library/jest-dom/extend-expect'
import { renderWithQueryClient, screen, within } from '../utils/tests'
import { scrapedProject } from '../utils/tests/projects'
import ScrapedProjectDetails from '@/components/Project/ScrapedProjectDetails'
import Env from '../utils/config/Env'

jest.mock('@/services/currentUser', () => ({
  CurrentUserQueryOptions: {
    currentUser: () => ({ queryKey: ['currentUser'], queryFn: () => null }),
  },
}))
const mockGetProject = jest.fn()
jest.mock('@/services/projects', () => ({
  ProjectsQueryKey: 'projects',
  Projects: { getProject: (id: number) => mockGetProject(id) },
}))
jest.mock('../utils/config/Env', () => ({
  __esModule: true,
  default: { contactMail: 'team@example.com', siteUrl: 'https://www.universiteams.com' },
}))

describe('ScrapedProjectDetails', () => {
  beforeEach(() => {
    mockGetProject.mockResolvedValue(scrapedProject())
    Env.interestFormUrl = 'https://forms.test/?code=PROJECT_CODE'
  })

  it('should say where the project comes from, and that it takes no requests here', () => {
    renderWithQueryClient(<ScrapedProjectDetails project={scrapedProject()} />)

    expect(screen.getByTestId('scraped-project-meta')).toHaveTextContent('Fuente pública')
    expect(screen.getByTestId('scraped-project-notice')).toHaveTextContent(
      'no se pueden enviar solicitudes de inscripción'
    )
    const sources = screen.getAllByTestId('scraped-project-source')
    expect(sources[0]).toHaveTextContent(
      'Fuente: UTN San Nicolás, consultada el 1 de enero de 2027.'
    )
    expect(within(sources[1]).getByRole('link', { name: 'UTN Rectorado' })).toHaveAttribute(
      'href',
      'https://utn.test/'
    )
    expect(screen.queryByRole('button', { name: /inscripción/ })).toBeNull()
  })

  it('should show its facts, with a link to the list of its regional', () => {
    renderWithQueryClient(<ScrapedProjectDetails project={scrapedProject()} />)

    const facts = screen.getByTestId('scraped-project-facts')
    for (const fact of [
      'Ana Pérez',
      'Luis Gómez',
      'Materiales',
      'MATCSN8652',
      '1 de abril de 2023',
    ])
      expect(facts).toHaveTextContent(fact)
    expect(within(facts).getByRole('link', { name: 'UTN Regional San Nicolás' })).toHaveAttribute(
      'href',
      '/projects?university=1&facility=3'
    )
  })

  it('should link the form and the correction email with the code', () => {
    renderWithQueryClient(<ScrapedProjectDetails project={scrapedProject()} />)

    expect(screen.getByTestId('scraped-project-interest')).toHaveAttribute(
      'href',
      'https://forms.test/?code=MATCSN8652'
    )
    const correction = screen.getByTestId('scraped-project-correction').getAttribute('href')
    expect(correction).toMatch(/^mailto:team@example.com/)
    expect(correction).toContain('MATCSN8652')
  })

  it.each([
    ['the project is finished', true, 'https://forms.test/?code=PROJECT_CODE'],
    ['there is no form', false, ''],
  ])('should have no "Me interesa" when %s', (_, isDown, formUrl) => {
    Env.interestFormUrl = formUrl
    renderWithQueryClient(<ScrapedProjectDetails project={scrapedProject({ isDown })} />)

    expect(screen.queryByTestId('scraped-project-interest')).toBeNull()
    expect(screen.queryByText('Finalizado') !== null).toBe(isDown)
  })

  it("should show the user's favorite, which the server doesn't know", async () => {
    mockGetProject.mockResolvedValue(scrapedProject({ isFavorite: true, favoriteCount: 3 }))
    renderWithQueryClient(<ScrapedProjectDetails project={scrapedProject()} />)

    expect(
      await screen.findByRole('button', { name: 'Guardar en marcadores', pressed: true })
    ).toHaveTextContent('3')
  })

  it('should keep the facts when that request fails, unless the project was taken down', async () => {
    mockGetProject.mockRejectedValue(new Error('Network Error'))
    const { unmount } = renderWithQueryClient(<ScrapedProjectDetails project={scrapedProject()} />)
    await new Promise((done) => setTimeout(done, 20))
    expect(screen.getByTestId('scraped-project-facts')).toBeInTheDocument()
    unmount()

    mockGetProject.mockRejectedValue(
      Object.assign(new Error(), { isAxiosError: true, response: { status: 404 } })
    )
    renderWithQueryClient(<ScrapedProjectDetails project={scrapedProject()} />)
    expect(await screen.findByText('No se encontró el proyecto')).toBeInTheDocument()
  })
})
