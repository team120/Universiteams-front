import ProjectInList, { Scraped } from '@/entities/Project/ProjectInList'
import Env from '../config/Env'
import Dates from '../string/Dates'
import Urls from '../string/Urls'

type ScrapedProject = Scraped<ProjectInList>

// "UTN Regional San Nicolás"
export const facilityName = (project: ProjectInList) => {
  const facility = project.researchDepartments[0]?.facility
  return facility && `${facility.institution.abbreviation} ${facility.name}`
}

// The facility's list, as the filters write it in the URL
export const facilityHref = (project: ProjectInList) => {
  const facility = project.researchDepartments[0]?.facility
  return facility && `/projects?university=${facility.institution.id}&facility=${facility.id}`
}

export const scrapedDescription = (project: ScrapedProject) => {
  const { externalCode, director, coDirector, startDate, endDate } = project
  const place = facilityName(project)
  const area = project.researchDepartments[0]?.name
  return [
    `Proyecto de investigación${place ? ` de ${place}` : ''}`,
    `Dirección: ${[director, coDirector].filter(Boolean).join(', ')}`,
    area && `Área: ${area}`,
    `Del ${Dates.formatDateInWords(startDate)} al ${Dates.formatDateInWords(endDate)}`,
    `Código ${externalCode}.`,
  ]
    .filter(Boolean)
    .join('. ')
}

const director = (roleName: string, name: string) => ({
  '@type': 'OrganizationRole',
  roleName,
  member: { '@type': 'Person', name },
})

export const scrapedJsonLd = (project: ScrapedProject) => {
  const department = project.researchDepartments[0]
  return {
    '@context': 'https://schema.org',
    '@type': 'ResearchProject',
    name: project.name,
    description: scrapedDescription(project),
    identifier: project.externalCode,
    url: new URL(`/projects/${project.id}`, Env.siteUrl).href,
    foundingDate: project.startDate,
    // The planned end isn't a dissolution until it arrives
    ...(project.isDown && { dissolutionDate: project.endDate }),
    ...(department && {
      knowsAbout: department.name,
      parentOrganization: {
        '@type': 'CollegeOrUniversity',
        name: `${department.facility.institution.name}, ${department.facility.name}`,
      },
    }),
    member: [
      director('Director', project.director),
      ...(project.coDirector ? [director('Codirector', project.coDirector)] : []),
    ],
  }
}

// The text that stands for the project's code in NEXT_PUBLIC_INTEREST_FORM_URL
export const codePlaceholder = 'PROJECT_CODE'

// The "Me interesa" form with the project's code filled in, or undefined without a form
export const interestFormHref = (formUrl: string, code: string) =>
  Urls.externalHref(formUrl)?.replaceAll(codePlaceholder, encodeURIComponent(code))

// An email to ask for a correction, or to take the project out
export const correctionHref = (contactMail: string, code: string) =>
  `mailto:${contactMail}?subject=${encodeURIComponent(`[UNIVERSITEAMS] Corrección o baja: ${code}`)}`
