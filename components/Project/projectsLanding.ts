import type { Metadata } from 'next'
import { PublicApi } from '@/services/publicApi'
import { ProjectOrigin } from '@/entities/Project/ProjectInList'
import { facilityName } from 'utils/project/scrapedProject'
import { projectsInput } from './projectFilters'

// The lists that search engines may index, and that the server renders with their projects: every
// project, or those of a university or a regional. Any other parameter (a search, a sort, the
// user's own lists) makes a list for its visitor, which the browser loads
const landingParams = ['university', 'facility']

export type PageSearchParams = Record<string, string | string[] | undefined>

export const toUrlParams = (searchParams: PageSearchParams) =>
  new URLSearchParams(
    Object.entries(searchParams).flatMap(([name, value]) =>
      [value ?? []].flat().map((item): [string, string] => [name, item])
    )
  )

export const landingPath = (params: URLSearchParams): string | undefined => {
  const isLanding = [...params].every(
    ([name, value]) => landingParams.includes(name) && /^[1-9]\d{0,8}$/.test(value)
  )
  const isRepeated = new Set(params.keys()).size < [...params].length
  // A regional without its university isn't a URL the filters write
  if (!isLanding || isRepeated || (params.has('facility') && !params.has('university'))) return
  const query = landingParams
    .filter((name) => params.has(name))
    .map((name) => `${name}=${params.get(name)}`)
    .join('&')
  return query ? `/projects?${query}` : '/projects'
}

export const landingMetadata = async (params: URLSearchParams): Promise<Metadata> => {
  const path = landingPath(params)
  if (!path) return {}
  const result = await PublicApi.projects({
    ...projectsInput(params, 1),
    origin: ProjectOrigin.Scraped,
    limit: 1,
  })
  // The demo projects alone aren't worth a visit from a search engine
  const project = result?.projects[0]
  if (!project) return {}

  const place = params.has('facility')
    ? facilityName(project)
    : params.has('university')
      ? project.researchDepartments[0]?.facility.institution.abbreviation
      : undefined
  return {
    title: place ? `Proyectos de investigación de ${place}` : 'Proyectos de investigación',
    description: place
      ? `Proyectos de investigación en curso de ${place}: tema, dirección, área y fechas de cada uno, con enlaces a su fuente oficial.`
      : 'Proyectos de investigación en curso de la UTN, por regional y área: tema, dirección y fechas de cada uno, con enlaces a su fuente oficial.',
    alternates: { canonical: path },
    robots: { index: true },
  }
}
