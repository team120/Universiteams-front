import Project from '@/entities/Project/Project'
import { ProjectOrigin, Scraped } from '@/entities/Project/ProjectInList'

const sanNicolas = {
  id: 7,
  name: 'Materiales',
  abbreviation: 'MA',
  facility: {
    id: 3,
    name: 'Regional San Nicolás',
    abbreviation: 'FRSN',
    institution: { id: 1, name: 'Universidad Tecnológica Nacional', abbreviation: 'UTN' },
  },
}

export const scrapedProject = (overrides: Partial<Project> = {}) =>
  ({
    id: 90,
    name: 'Corrosión de aceros inoxidables',
    type: 'Formal',
    origin: ProjectOrigin.Scraped,
    externalCode: 'MATCSN8652',
    startDate: '2023-04-01',
    endDate: '2027-03-31',
    creationDate: '2027-01-01',
    director: 'Ana Pérez',
    coDirector: 'Luis Gómez',
    sources: [
      {
        id: 'utn-frsn',
        name: 'UTN San Nicolás',
        url: 'https://frsn.test/a.pdf',
        readOn: '2027-01-01',
      },
      {
        id: 'utn-rectorado',
        name: 'UTN Rectorado',
        url: 'https://utn.test/',
        readOn: '2027-01-01',
      },
    ],
    description: null,
    summary: null,
    isDown: false,
    userCount: 0,
    favoriteCount: 2,
    researchDepartments: [sanNicolas],
    interests: [],
    enrollments: [],
    ...overrides,
  }) as unknown as Scraped<Project>

export const nativeProject = (overrides: Partial<Project> = {}) =>
  scrapedProject({
    id: 5,
    name: 'Divulgación científica',
    origin: ProjectOrigin.Native,
    externalCode: null,
    startDate: null,
    director: null,
    coDirector: null,
    sources: [],
    ...overrides,
  }) as Project
