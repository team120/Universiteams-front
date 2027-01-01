import '@testing-library/jest-dom/extend-expect'
import { render, screen } from '../utils/tests'
import { nativeProject, scrapedProject } from '../utils/tests/projects'
import ProjectsPage, { generateMetadata as listMetadata } from 'src/app/projects/page'
import ProjectPage, { generateMetadata as projectMetadata } from 'src/app/projects/[id]/page'
import sitemap from 'src/app/sitemap'
import { landingPath } from '@/components/Project/projectsLanding'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { ProjectQueryOptions } from '@/services/projects'
import { projectsInput, projectsPerPage } from '@/components/Project/projectFilters'

const notFoundError = new Error('NEXT_NOT_FOUND')
jest.mock('next/navigation', () => ({
  notFound: () => {
    throw notFoundError
  },
}))
jest.mock('next/server', () => ({ connection: () => Promise.resolve() }))
// Stands for the real list: what it finds in the cache on its first render
let mockSearch = ''
jest.mock('@/components/Project/ProjectsBrowser', () => ({
  __esModule: true,
  default: () => <HydratedList />,
}))
jest.mock('@/components/Project/ProjectDetails', () => ({
  __esModule: true,
  default: ({ id }: { id: unknown }) => <p>native {JSON.stringify(id)}</p>,
}))
jest.mock('@/components/Project/ScrapedProjectDetails', () => ({
  __esModule: true,
  default: ({ project }: { project: { name: string } }) => <p>scraped {project.name}</p>,
}))

const HydratedList = () => {
  const { data } = useQuery({
    ...ProjectQueryOptions.projects(
      1,
      projectsPerPage,
      projectsInput(new URLSearchParams(mockSearch), 1)
    ),
    enabled: false,
  })
  return <p>{data ? data.projects.map(({ name }) => name).join() : 'nothing'}</p>
}

const mockFetch = jest.fn()
const answer = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: () => Promise.resolve(body),
})
const requests = () => mockFetch.mock.calls.map(([url]) => new URL(url, 'http://app.test'))

beforeEach(() => {
  process.env.BACKEND_PROXY_TARGET = 'http://api.test/'
  AbortSignal.timeout ??= () => new AbortController().signal
  global.fetch = mockFetch
  mockFetch.mockReset()
  mockFetch.mockImplementation((url: string) => {
    const { pathname, searchParams } = new URL(url)
    if (pathname === '/projects/90') return Promise.resolve(answer(scrapedProject()))
    if (pathname === '/projects/5') return Promise.resolve(answer(nativeProject()))
    if (pathname !== '/projects') return Promise.resolve(answer({}, 404))
    const projects =
      searchParams.get('isDown') === 'true'
        ? [scrapedProject({ id: 91, isDown: true })]
        : searchParams.get('origin') === 'scraped'
          ? [scrapedProject()]
          : [nativeProject(), scrapedProject()]
    return Promise.resolve(answer({ projects, projectCount: projects.length }))
  })
})
afterEach(() => {
  delete process.env.BACKEND_PROXY_TARGET
})

const renderList = async (search: string) => {
  mockSearch = search
  const searchParams = Promise.resolve(Object.fromEntries(new URLSearchParams(search)))
  const page = await ProjectsPage({ searchParams })
  return render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>)
}

describe('The projects list on the server', () => {
  it.each(['', 'university=1&facility=3'])(
    "should give the browser the projects of '/projects?%s'",
    async (search) => {
      await renderList(search)
      expect(
        screen.getByText('Divulgación científica,Corrosión de aceros inoxidables')
      ).toBeInTheDocument()
    }
  )

  it('should leave the other lists to the browser', async () => {
    await renderList('generalSearch=agua')
    expect(screen.getByText('nothing')).toBeInTheDocument()
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('should tell the real projects from the examples', async () => {
    await renderList('')
    expect(screen.getByTestId('demo-banner')).toHaveTextContent(
      'Los proyectos con la etiqueta «Fuente pública» son reales'
    )
  })

  it.each([
    ['', '/projects'],
    ['facility=3&university=1', '/projects?university=1&facility=3'],
    ['university=1', '/projects?university=1'],
    ['facility=3', undefined],
    ['university=1&university=2', undefined],
    ['university=x', undefined],
    ['university=1&facility=3&department=7', undefined],
    ['isFavorite=true', undefined],
    ['sortBy=name', undefined],
  ])('should take ?%s as the indexable list %p', (search, path) => {
    expect(landingPath(new URLSearchParams(search))).toBe(path)
  })

  it('should be indexable, with the place in the title', async () => {
    const searchParams = Promise.resolve({ university: '1', facility: '3' })
    expect(await listMetadata({ searchParams })).toMatchObject({
      title: 'Proyectos de investigación de UTN Regional San Nicolás',
      alternates: { canonical: '/projects?university=1&facility=3' },
      robots: { index: true },
    })
  })

  it("should keep the layout's noindex on other lists, and on those with only examples", async () => {
    expect(await listMetadata({ searchParams: Promise.resolve({ sortBy: 'name' }) })).toEqual({})
    mockFetch.mockResolvedValue(answer({ projects: [], projectCount: 0 }))
    expect(await listMetadata({ searchParams: Promise.resolve({}) })).toEqual({})
  })
})

describe("A project's page on the server", () => {
  const open = (id: string) => ({ params: Promise.resolve({ id }) })

  it('should be indexable and have structured data for a scraped project', async () => {
    const { container } = render(await ProjectPage(open('90')))
    expect(screen.getByText('scraped Corrosión de aceros inoxidables')).toBeInTheDocument()
    expect(screen.queryByTestId('demo-banner')).toBeNull()
    expect(JSON.parse(container.querySelector('script')!.innerHTML)).toMatchObject({
      '@type': 'ResearchProject',
      identifier: 'MATCSN8652',
      url: 'https://www.universiteams.com/projects/90',
      parentOrganization: { name: 'Universidad Tecnológica Nacional, Regional San Nicolás' },
    })

    const metadata = await projectMetadata(open('90'))
    expect(metadata).toMatchObject({
      title: 'Corrosión de aceros inoxidables',
      alternates: { canonical: '/projects/90' },
      robots: { index: true },
    })
    expect(metadata.description).toContain('Dirección: Ana Pérez, Luis Gómez')
  })

  it('should have the demo banner and no indexing for a native project', async () => {
    render(await ProjectPage(open('5')))
    expect(screen.getByText('native 5')).toBeInTheDocument()
    expect(screen.getByTestId('demo-banner')).toHaveTextContent('datos de demostración')
    expect(await projectMetadata(open('5'))).toEqual({ title: 'Divulgación científica' })
  })

  it.each(['404', 'abc', '0', '5x'])('should answer 404 for /projects/%s', async (id) => {
    await expect(ProjectPage(open(id))).rejects.toBe(notFoundError)
  })

  it('should fail, not answer 404, when the API fails', async () => {
    mockFetch.mockResolvedValue(answer({}, 503))
    await expect(ProjectPage(open('90'))).rejects.toThrow('The API answered 503 to /projects/90')
  })
})

describe('sitemap.xml', () => {
  it('should list the static pages, the lists with scraped projects, and those projects', async () => {
    expect((await sitemap()).map(({ url }) => url)).toEqual(
      [
        '/about',
        '/help',
        '/projects',
        '/projects?university=1&facility=3',
        '/projects/90',
        '/projects/91',
      ].map((path) => `https://www.universiteams.com${path}`)
    )
    expect(requests().every(({ searchParams }) => searchParams.get('origin') === 'scraped')).toBe(
      true
    )
  })

  it('should list only the static pages with an API that ignores the origin filter', async () => {
    const demo = nativeProject({ origin: undefined })
    mockFetch.mockResolvedValue(answer({ projects: [demo], projectCount: 1 }))
    expect(await sitemap()).toHaveLength(2)
    expect(await listMetadata({ searchParams: Promise.resolve({}) })).toEqual({})
  })

  it('should fail instead of listing fewer pages when the API fails', async () => {
    mockFetch.mockResolvedValue(answer({}, 500))
    await expect(sitemap()).rejects.toThrow()
  })
})
