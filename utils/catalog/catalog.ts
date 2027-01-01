// The catalog's data, for server components, the sitemap and tests. A client component that
// imports this file would send the whole JSON to the browser: pass it what it needs as props
import data from '../../data/catalog/projects.json'
import { CatalogListItem, CatalogStatus } from './filters'
import { slugify } from './slugify'
import type { CatalogData, CatalogProject } from './types'

const catalog = data as CatalogData

export interface CatalogFacet {
  slug: string
  name: string
  projects: CatalogListItem[]
}

// Today's date in Argentina (YYYY-MM-DD). The pages are static, so it's the day of the build
const today = () =>
  new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' })

// From the end date: no source says whether a project is active
export const projectStatus = (
  { endDate }: Pick<CatalogProject, 'endDate'>,
  date = today()
): CatalogStatus => (endDate >= date ? 'active' : 'finished')

export const sourceOf = ({ id, url }: CatalogProject['sources'][number]) => ({
  ...catalog.sources[id],
  url,
})

export const catalogSources = Object.values(catalog.sources)

export const catalogProjects: CatalogProject[] = catalog.projects

export const findProject = (slug: string) =>
  catalogProjects.find((project) => project.slug === slug)

// Active projects first, then the newest
export const catalogListItems: CatalogListItem[] = catalogProjects
  .map((project) => ({
    slug: project.slug,
    code: project.code,
    title: project.title,
    director: project.director,
    coDirector: project.coDirector,
    faculty: project.faculty,
    area: project.area,
    startYear: Number(project.startDate.slice(0, 4)),
    endYear: Number(project.endDate.slice(0, 4)),
    status: projectStatus(project),
  }))
  .sort(
    (a, b) =>
      a.status.localeCompare(b.status) ||
      b.startYear - a.startYear ||
      a.title.localeCompare(b.title, 'es')
  )

const facetsBy = (field: 'faculty' | 'area'): CatalogFacet[] => {
  const facets = new Map<string, CatalogListItem[]>()
  for (const item of catalogListItems) {
    facets.set(item[field], [...(facets.get(item[field]) ?? []), item])
  }
  return [...facets]
    .map(([name, projects]) => ({ slug: slugify(name), name, projects }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

export const faculties = facetsBy('faculty')
export const areas = facetsBy('area')

export const catalogPaths = [
  '/catalog',
  ...faculties.map(({ slug }) => `/catalog/faculties/${slug}`),
  ...areas.map(({ slug }) => `/catalog/areas/${slug}`),
  ...catalogProjects.map(({ slug }) => `/catalog/projects/${slug}`),
]
