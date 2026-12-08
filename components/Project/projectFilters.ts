import { Order } from '@/entities/HelpTypes/Order'
import { ProjectSortAttribute } from '@/entities/Project/ProjectInList'

// The bar's filters: "Limpiar filtros" clears these, and keeps the search, the sort and the view
export const projectBarFilterParams = [
  'university',
  'facility',
  'department',
  'interest',
  'type',
  'isDown',
  'dateFrom',
]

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
