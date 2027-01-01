export type CatalogSourceId = 'frsn' | 'rectorado'

export interface CatalogSource {
  name: string
  url: string
  // The day the source was read (YYYY-MM-DD)
  readOn: string
}

// A project as published by its university. Never add the team's members: the lists include
// students, and the catalog only names who directs each project
export interface CatalogProject {
  slug: string
  code: string
  title: string
  director: string
  coDirector?: string
  faculty: string
  area: string
  // YYYY-MM-DD
  startDate: string
  endDate: string
  // Only with the right to publish it, which abstractBasis states (a license or a permission)
  abstract?: string
  abstractBasis?: string
  // Where the data comes from, the most specific page first
  sources: { id: CatalogSourceId; url: string }[]
}

export interface CatalogData {
  sources: Record<CatalogSourceId, CatalogSource>
  projects: CatalogProject[]
}
