import data from '../data/catalog/projects.json'
import {
  areas,
  catalogListItems,
  catalogPaths,
  catalogProjects,
  faculties,
  projectStatus,
} from '../utils/catalog/catalog'
import { catalogProblems } from '../utils/catalog/validate'

const project = {
  slug: 'matcsn8652',
  code: 'MATCSN8652',
  title: 'Valorización de cenizas',
  director: 'Gisela Pelozo',
  faculty: 'San Nicolás',
  area: 'Materiales',
  startDate: '2023-04-01',
  endDate: '2027-03-31',
  sources: [{ id: 'frsn', url: 'https://www.frsn.utn.edu.ar/a.pdf' }],
}

describe('The committed catalog', () => {
  it('should have no problems', () => {
    expect(catalogProblems(data.projects)).toEqual([])
    for (const { url, readOn } of Object.values(data.sources)) {
      expect(url).toMatch(/^https:\/\//)
      expect(readOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('should have both sources', () => {
    const fromFrsn = catalogProjects.filter(({ sources }) => sources[0].id === 'frsn')
    expect(fromFrsn.length).toBeGreaterThan(0)
    expect(fromFrsn.every(({ faculty }) => faculty === 'San Nicolás')).toBe(true)
    expect(catalogProjects.length).toBeGreaterThan(fromFrsn.length)
  })
})

describe('catalogProblems', () => {
  const problemsOf = (changes: object) => catalogProblems([{ ...project, ...changes }])

  it('should accept a complete project', () => {
    expect(catalogProblems([project])).toEqual([])
  })

  it.each(['slug', 'code', 'title', 'director', 'faculty', 'area', 'startDate', 'endDate'])(
    'should report a project without %s',
    (field) => {
      const name = field === 'code' ? 'matcsn8652' : 'MATCSN8652'
      expect(problemsOf({ [field]: undefined })).toEqual([`${name}: no ${field}`])
    }
  )

  it('should report a repeated slug', () => {
    expect(catalogProblems([project, { ...project, code: 'OTHER1' }])).toEqual([
      'OTHER1: repeated slug matcsn8652',
    ])
  })

  it.each([{ sources: undefined }, { sources: [] }, { sources: [{ id: 'frsn' }] }])(
    'should report a missing source URL (%p)',
    (changes) => {
      expect(problemsOf(changes)).toEqual(['MATCSN8652: no http(s) source URL'])
    }
  )

  it('should report a source URL that is not http(s)', () => {
    expect(problemsOf({ sources: [{ id: 'frsn', url: 'javascript:alert(1)' }] })).toEqual([
      'MATCSN8652: no http(s) source URL',
    ])
  })

  it.each(['2027-02-30', '31/03/2027', '2027-3-1'])('should report the date %s', (endDate) => {
    expect(problemsOf({ endDate })).toEqual([`MATCSN8652: endDate is not a date: ${endDate}`])
  })

  it('should report an end before the start', () => {
    expect(problemsOf({ endDate: '2022-03-31' })).toEqual(['MATCSN8652: ends before it starts'])
  })

  it('should report the team members, and any other unknown field', () => {
    expect(problemsOf({ members: ['Una Estudiante'] })).toEqual([
      'MATCSN8652: unknown field members',
    ])
  })

  it('should report an abstract without its basis', () => {
    expect(problemsOf({ abstract: 'Un resumen' })).toEqual([
      'MATCSN8652: abstract without abstractBasis',
    ])
    expect(problemsOf({ abstract: 'Un resumen', abstractBasis: 'CC BY 4.0' })).toEqual([])
  })
})

describe('Project status', () => {
  it('should be active until the end date, included', () => {
    expect(projectStatus({ endDate: '2027-03-31' }, '2027-03-31')).toBe('active')
    expect(projectStatus({ endDate: '2027-03-31' }, '2027-04-01')).toBe('finished')
  })
})

describe('Faculties and areas', () => {
  it.each([
    ['faculties', faculties],
    ['areas', areas],
  ])('every project should be in one of the %s, each with its own slug', (_, facets) => {
    expect(facets.flatMap(({ projects }) => projects)).toHaveLength(catalogListItems.length)
    expect(new Set(facets.map(({ slug }) => slug)).size).toBe(facets.length)
  })

  it('should have a path per page, without repeats', () => {
    expect(new Set(catalogPaths).size).toBe(catalogPaths.length)
    expect(catalogPaths).toHaveLength(1 + faculties.length + areas.length + catalogProjects.length)
    expect(catalogPaths).toContain('/catalog/faculties/san-nicolas')
  })
})
