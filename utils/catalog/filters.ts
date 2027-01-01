import { slugify, withoutAccents } from './slugify'

export type CatalogStatus = 'active' | 'finished'

export const statusLabels: Record<CatalogStatus, string> = {
  active: 'Vigente',
  finished: 'Finalizado',
}

// What the list shows of a project. It travels to the browser for every project, so it's only
// what the cards and the filters use
export interface CatalogListItem {
  slug: string
  code: string
  title: string
  director: string
  coDirector?: string
  faculty: string
  area: string
  startYear: number
  endYear: number
  status: CatalogStatus
}

export interface CatalogFilters {
  text?: string
  // Slugs
  faculty?: string | null
  area?: string | null
  status?: string | null
  year?: string | null
}

// UTN's table pads the codes with zeros (MATCSN0008652) and the catalog doesn't (MATCSN8652)
const withoutCodePadding = (word: string) => word.replace(/^([a-z]+)0+(?=\d)/, '$1')

// Every word of the text must be in the project, in any field, whatever its case and accents
export const filterCatalog = (projects: CatalogListItem[], filters: CatalogFilters) => {
  const words = withoutAccents(filters.text ?? '')
    .split(/\s+/)
    .filter(Boolean)
  return projects.filter((project) => {
    if (filters.faculty && slugify(project.faculty) !== filters.faculty) return false
    if (filters.area && slugify(project.area) !== filters.area) return false
    if (filters.status && project.status !== filters.status) return false
    if (filters.year && String(project.startYear) !== filters.year) return false
    if (words.length === 0) return true
    const { title, code, director, coDirector, faculty, area } = project
    const content = withoutAccents(
      [title, code, director, coDirector, faculty, area].filter(Boolean).join(' ')
    )
    return words.every(
      (word) => content.includes(word) || content.includes(withoutCodePadding(word))
    )
  })
}
