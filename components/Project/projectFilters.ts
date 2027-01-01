import { Order } from '@/entities/HelpTypes/Order'
import { ProjectOrigin, ProjectSortAttribute, RequestState } from '@/entities/Project/ProjectInList'
import SelectItem from '@/entities/HelpTypes/SelectItem'
import type { GetProjectsInput } from '@/services/projects'

// The bar's filters: "Limpiar filtros" clears these, and keeps the search, the sort and the view
export const projectBarFilterParams = [
  'university',
  'facility',
  'department',
  'interest',
  'type',
  'origin',
  'isDown',
  'dateFrom',
]

export const originOptions: SelectItem[] = [
  { value: ProjectOrigin.Scraped, label: 'Fuentes públicas' },
  { value: ProjectOrigin.Native, label: 'Publicados en Universiteams' },
]

export const projectsPerPage = 10

const idParam = (params: Pick<URLSearchParams, 'get'>, name: string) => {
  const value = params.get(name)
  return value ? parseInt(value) : undefined
}

// What the list asks the API for a URL. The server asks the same, so that the browser finds the
// server's answer under its own query
export const projectsInput = (
  params: Pick<URLSearchParams, 'get' | 'getAll'>,
  page: number
): GetProjectsInput => ({
  generalSearchTerm: params.get('generalSearch') || undefined,
  institutionId: idParam(params, 'university'),
  facilityId: idParam(params, 'facility'),
  researchDepartmentId: idParam(params, 'department'),
  interestIds: params.getAll('interest').map((id) => parseInt(id)),
  userId: idParam(params, 'user'),
  type: params.get('type') || undefined,
  origin: params.get('origin') || undefined,
  requestStates: params.getAll('requestState').map((state) => state as RequestState),
  isDown: params.get('isDown') === 'true',
  isFavorite: params.get('isFavorite') === 'true',
  dateFrom: params.get('dateFrom') ? new Date(params.get('dateFrom')!) : undefined,
  sortBy: (params.get('sortBy') as ProjectSortAttribute) || undefined,
  order: (params.get('order') as Order) || undefined,
  offset: (page - 1) * projectsPerPage,
  limit: projectsPerPage,
})

// The sort the API applies: by creation date, newest first, when there's none;
// ascending when there's a field and no order
export const effectiveSort = (searchQuery: Pick<URLSearchParams, 'get'>) => {
  const sortBy = searchQuery.get('sortBy')
  const order = searchQuery.get('order') as Order | null
  return {
    sortBy: sortBy || ProjectSortAttribute.CreationDate,
    order: order || (sortBy ? Order.ASC : Order.DESC),
  }
}

// A regional belongs to a university, and a department to a regional:
// changing or removing one drops the filters below it
export const dependentFilterParams: Record<string, string[]> = {
  university: ['facility', 'department'],
  facility: ['department'],
}
