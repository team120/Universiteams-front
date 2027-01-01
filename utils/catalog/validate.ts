// What must hold for every project of data/catalog/projects.json, checked by the tests

const requiredFields = [
  'slug',
  'code',
  'title',
  'director',
  'faculty',
  'area',
  'startDate',
  'endDate',
]
const knownFields = new Set([
  ...requiredFields,
  'coDirector',
  'abstract',
  'abstractBasis',
  'sources',
])

const isDate = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

const hasUrl = (source: unknown) =>
  typeof source === 'object' &&
  source !== null &&
  'url' in source &&
  /^https?:\/\/\S+$/.test(String(source.url))

// One line per problem. Takes any objects: it's what checks that they are projects
export const catalogProblems = (projects: Record<string, unknown>[]): string[] => {
  const problems: string[] = []
  const slugs = new Set<unknown>()
  for (const project of projects) {
    const { slug, startDate, endDate, sources } = project
    const report = (problem: string) => problems.push(`${project.code ?? slug}: ${problem}`)

    for (const field of requiredFields) {
      if (typeof project[field] !== 'string' || !project[field]) report(`no ${field}`)
    }
    // An unknown field could be personal data, such as the team's members
    for (const field of Object.keys(project)) {
      if (!knownFields.has(field)) report(`unknown field ${field}`)
    }
    if (slug && slugs.has(slug)) report(`repeated slug ${slug}`)
    slugs.add(slug)
    for (const field of ['startDate', 'endDate']) {
      if (project[field] && !isDate(project[field])) {
        report(`${field} is not a date: ${project[field]}`)
      }
    }
    if (isDate(startDate) && isDate(endDate) && String(endDate) < String(startDate)) {
      report('ends before it starts')
    }
    if (!Array.isArray(sources) || sources.length === 0 || !sources.every(hasUrl)) {
      report('no http(s) source URL')
    }
    if (project.abstract && !project.abstractBasis) report('abstract without abstractBasis')
  }
  return problems
}
