import '@testing-library/jest-dom/extend-expect'
import { render, screen, within } from '../utils/tests'
import CatalogProjectDetails from '@/components/Catalog/CatalogProjectDetails'
import AreaPage, * as areaRoute from 'src/app/catalog/areas/[area]/page'
import FacultyPage, * as facultyRoute from 'src/app/catalog/faculties/[faculty]/page'
import ProjectPage, * as projectRoute from 'src/app/catalog/projects/[slug]/page'
import CatalogHomePage from 'src/app/catalog/page'
import { areas, catalogProjects, faculties } from '../utils/catalog/catalog'
import { correctionHref, interestFormHref } from '../utils/catalog/contact'
import type { CatalogProject } from '../utils/catalog/types'
import Env from '../utils/config/Env'

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  notFound: () => {
    throw new Error('404')
  },
}))

const disclaimer = 'Sitio no oficial. Datos tomados de fuentes públicas de cada universidad.'
const formUrl = 'https://docs.google.com/forms/d/e/x/viewform?usp=pp_url&entry.1=PROJECT_CODE'

const project: CatalogProject = {
  slug: 'matcsn8652',
  code: 'MATCSN8652',
  title: 'Valorización de cenizas',
  director: 'Gisela Pelozo',
  coDirector: 'Miguel Unsen',
  faculty: 'San Nicolás',
  area: 'Materiales',
  startDate: '2023-04-01',
  endDate: '2999-03-31',
  sources: [{ id: 'frsn', url: 'https://www.frsn.utn.edu.ar/a.pdf' }],
}

describe('Catalog project', () => {
  const original = { ...Env }
  beforeEach(() => {
    Object.assign(Env, { interestFormUrl: formUrl, contactMail: 'info@universiteams.com' })
  })
  afterAll(() => {
    Object.assign(Env, original)
  })

  it('should show its facts, its source and who to ask for a correction', () => {
    render(<CatalogProjectDetails project={project} />)

    expect(screen.getByRole('heading', { level: 1, name: project.title })).toBeInTheDocument()
    expect(screen.getByTestId('catalog-project-status')).toHaveTextContent('Vigente')
    const facts = screen.getByTestId('catalog-project-facts')
    for (const fact of ['Gisela Pelozo', 'Miguel Unsen', '1 de abril de 2023', 'MATCSN8652']) {
      expect(facts).toHaveTextContent(fact)
    }
    expect(within(facts).getByRole('link', { name: /San Nicolás/ })).toHaveAttribute(
      'href',
      '/catalog/faculties/san-nicolas'
    )
    expect(within(facts).getByRole('link', { name: 'Materiales' })).toHaveAttribute(
      'href',
      '/catalog/areas/materiales'
    )
    const source = screen.getByTestId('catalog-project-source')
    expect(source).toHaveTextContent(/consultada el \d+ de \w+ de \d{4}/)
    expect(within(source).getByRole('link')).toHaveAttribute('href', project.sources[0].url)
    expect(screen.getByTestId('catalog-project-correction')).toHaveAttribute(
      'href',
      correctionHref('info@universiteams.com', 'MATCSN8652')
    )
    expect(screen.getByText(disclaimer)).toBeInTheDocument()
  })

  it('should open the form with its code', () => {
    render(<CatalogProjectDetails project={project} />)
    expect(screen.getByRole('link', { name: 'Me interesa' })).toHaveAttribute(
      'href',
      'https://docs.google.com/forms/d/e/x/viewform?usp=pp_url&entry.1=MATCSN8652'
    )
  })

  it('should not offer the form when the project is finished, or without a form', () => {
    const { unmount } = render(
      <CatalogProjectDetails project={{ ...project, endDate: '2024-03-31' }} />
    )
    expect(screen.getByTestId('catalog-project-status')).toHaveTextContent('Finalizado')
    expect(screen.queryByRole('link', { name: 'Me interesa' })).not.toBeInTheDocument()
    unmount()

    Env.interestFormUrl = ''
    render(<CatalogProjectDetails project={project} />)
    expect(screen.queryByRole('link', { name: 'Me interesa' })).not.toBeInTheDocument()
  })
})

describe('interestFormHref', () => {
  it('should only accept a web address', () => {
    expect(interestFormHref(formUrl, 'A1')).toMatch(/entry\.1=A1$/)
    expect(interestFormHref('', 'A1')).toBeUndefined()
    expect(interestFormHref('javascript:alert(1)', 'A1')).toBeUndefined()
  })
})

describe('Catalog routes', () => {
  it('should build a page per project, faculty and area, and answer 404 to any other', async () => {
    expect(projectRoute.generateStaticParams()).toHaveLength(catalogProjects.length)
    expect(facultyRoute.generateStaticParams()).toContainEqual({ faculty: 'san-nicolas' })
    expect(areaRoute.generateStaticParams()).toContainEqual({ area: 'materiales' })
    for (const route of [projectRoute, facultyRoute, areaRoute]) {
      expect(route.dynamicParams).toBe(false)
    }
    const slug = Promise.resolve({ slug: 'nope' })
    await expect(projectRoute.generateMetadata({ params: slug })).rejects.toThrow('404')
  })

  it('/catalog should link to every faculty and area', () => {
    render(<CatalogHomePage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('UTN')
    expect(screen.getAllByTestId('catalog-facet-link').map((a) => a.getAttribute('href'))).toEqual([
      ...faculties.map(({ slug }) => `/catalog/faculties/${slug}`),
      ...areas.map(({ slug }) => `/catalog/areas/${slug}`),
    ])
    expect(screen.getByTestId('catalog-disclaimer')).toHaveTextContent(disclaimer)
  })

  it('a faculty page should list all of its projects', async () => {
    const params = Promise.resolve({ faculty: 'san-nicolas' })
    render(await FacultyPage({ params }))
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Proyectos de investigación de la UTN San Nicolás',
      })
    ).toBeInTheDocument()
    const expected = catalogProjects.filter(({ faculty }) => faculty === 'San Nicolás')
    expect(screen.getAllByTestId('catalog-card')).toHaveLength(expected.length)
    expect((await facultyRoute.generateMetadata({ params })).title).toBe(
      'Proyectos de investigación UTN San Nicolás'
    )
    expect(screen.getByTestId('catalog-disclaimer')).toHaveTextContent(disclaimer)
  })

  it('an area page should list all of its projects', async () => {
    const params = Promise.resolve({ area: 'materiales' })
    render(await AreaPage({ params }))
    const expected = catalogProjects.filter(({ area }) => area === 'Materiales')
    expect(screen.getAllByTestId('catalog-card')).toHaveLength(expected.length)
    expect((await areaRoute.generateMetadata({ params })).title).toBe(
      'Proyectos de investigación en materiales'
    )
  })

  it('a project page should describe it as a ResearchProject', async () => {
    const [first] = catalogProjects.filter(({ coDirector }) => coDirector)
    const params = Promise.resolve({ slug: first.slug })
    const { container } = render(await ProjectPage({ params }))
    const script = container.querySelector('script[type="application/ld+json"]')
    expect(JSON.parse(script?.innerHTML ?? '')).toMatchObject({
      '@type': 'ResearchProject',
      name: first.title,
      identifier: first.code,
      member: [
        { roleName: 'Director', member: { name: first.director } },
        { roleName: 'Codirector', member: { name: first.coDirector } },
      ],
    })
  })
})
