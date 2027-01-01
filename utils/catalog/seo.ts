import Env from '../config/Env'
import Dates from '../string/Dates'
import { projectStatus } from './catalog'
import type { CatalogProject } from './types'

export const projectDescription = (project: CatalogProject) => {
  const { code, director, coDirector, faculty, area, startDate, endDate } = project
  const people = [director, coDirector].filter(Boolean).join(', ')
  return `Proyecto de investigación de la UTN Facultad Regional ${faculty}. Dirección: ${people}. Área: ${area}. Del ${Dates.formatDateInWords(startDate)} al ${Dates.formatDateInWords(endDate)}. Código ${code}.`
}

const director = (roleName: string, name: string) => ({
  '@type': 'OrganizationRole',
  roleName,
  member: { '@type': 'Person', name },
})

export const projectJsonLd = (project: CatalogProject) => ({
  '@context': 'https://schema.org',
  '@type': 'ResearchProject',
  name: project.title,
  description: project.abstract ?? projectDescription(project),
  identifier: project.code,
  url: new URL(`/catalog/projects/${project.slug}`, Env.siteUrl).href,
  foundingDate: project.startDate,
  // The planned end isn't a dissolution until it arrives
  ...(projectStatus(project) === 'finished' && { dissolutionDate: project.endDate }),
  knowsAbout: project.area,
  parentOrganization: {
    '@type': 'CollegeOrUniversity',
    name: `Universidad Tecnológica Nacional, Facultad Regional ${project.faculty}`,
  },
  member: [
    director('Director', project.director),
    ...(project.coDirector ? [director('Codirector', project.coDirector)] : []),
  ],
})
