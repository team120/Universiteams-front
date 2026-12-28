'use client'
import React, { useState, useMemo, useEffect, useRef } from 'react'
import { NextPage } from 'next'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Group, Pagination, Text } from '@mantine/core'

import { CurrentUserQueryOptions } from '@/services/currentUser'
import { DepartmentsQueryKey, ResearchDepartments } from '@/services/departments'
import { Facilities, FacilitiesQueryKey } from '@/services/facilities'
import { Institutions, InstitutionQueryKey } from '@/services/institutions'
import { InterestQueryKey, Interests } from '@/services/interests'
import { ProjectQueryOptions } from '@/services/projects'

import { Url } from '@/services/url'
import { Order } from '@/entities/HelpTypes/Order'
import ProjectFilterBar from '@/components/Project/ProjectFilterBar'
import ProjectsHeader from '@/components/Project/ProjectsHeader'
import ProjectsList from '@/components/Project/ProjectsList'
import ErrorState from '@/components/Common/ErrorState/ErrorState'
import { projectsView } from '@/components/Layout/Navbar/navigation'
import { ProjectSortAttribute, RequestState } from '@/entities/Project/ProjectInList'

const ProjectsPage: NextPage = () => {
  const projectsPerPage = 10
  const [currentPage, setCurrentPage] = useState(1)

  const { data: currentUser, error: errorCurrentUser } = useQuery(
    CurrentUserQueryOptions.currentUser()
  )

  const sortAttributes = useMemo(
    () => [
      { value: ProjectSortAttribute.Name, label: 'nombre' },
      { value: ProjectSortAttribute.CreationDate, label: 'fecha creación' },
      ...(errorCurrentUser === null && currentUser !== undefined
        ? [{ value: ProjectSortAttribute.RequestEnrollmentCount, label: 'solicitudes' }]
        : []),
    ],
    [errorCurrentUser, currentUser]
  )

  const searchQuery = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery])

  const facilitiesQuery = useQuery({
    queryKey: [FacilitiesQueryKey, searchQuery.get('university')],
    queryFn: () =>
      Facilities.getFacilities({ institutionId: parseInt(searchQuery.get('university')!) }),
    enabled: !!searchQuery.get('university'),
  })

  const departmentsQuery = useQuery({
    queryKey: [DepartmentsQueryKey, searchQuery.get('facility')],
    queryFn: () =>
      ResearchDepartments.getResearchDepartments({
        facilityId: parseInt(searchQuery.get('facility')!),
      }),
    enabled: !!searchQuery.get('facility'),
  })

  const institutionsQuery = useQuery({
    queryKey: [InstitutionQueryKey],
    queryFn: Institutions.getInstitutions,
  })

  const interestsQuery = useQuery({
    queryKey: [InterestQueryKey],
    queryFn: Interests.getInterests,
  })

  const projectsQuery = useQuery(
    ProjectQueryOptions.projects(currentPage, projectsPerPage, {
      generalSearchTerm: searchQuery.get('generalSearch') || undefined,
      institutionId: searchQuery.get('university')
        ? parseInt(searchQuery.get('university')!)
        : undefined,
      facilityId: searchQuery.get('facility') ? parseInt(searchQuery.get('facility')!) : undefined,
      researchDepartmentId: searchQuery.get('department')
        ? parseInt(searchQuery.get('department')!)
        : undefined,
      interestIds: searchQuery.getAll('interest').map((id) => parseInt(id)),
      userId: searchQuery.get('user') ? parseInt(searchQuery.get('user')!) : undefined,
      type: searchQuery.get('type') || undefined,
      requestStates: searchQuery.getAll('requestState').map((state) => state as RequestState),
      isDown:
        searchQuery.get('isDown') === 'true'
          ? true
          : searchQuery.get('isDown') === 'false'
            ? false
            : undefined,
      isFavorite:
        searchQuery.get('isFavorite') === undefined
          ? undefined
          : searchQuery.get('isFavorite') === 'true',
      dateFrom: searchQuery.get('dateFrom') ? new Date(searchQuery.get('dateFrom')!) : undefined,
      sortBy: (searchQuery.get('sortBy') as ProjectSortAttribute) || undefined,
      order: (searchQuery.get('order') as Order) || undefined,
      offset: (currentPage - 1) * projectsPerPage,
      limit: projectsPerPage,
    })
  )

  const facilities = useMemo(() => {
    if (facilitiesQuery.data) {
      return facilitiesQuery.data.map((facility) => ({
        value: facility.id.toString(),
        label: facility.name,
      }))
    }
    return []
  }, [facilitiesQuery.data])

  const departments = useMemo(() => {
    if (departmentsQuery.data) {
      return departmentsQuery.data.map((department) => ({
        value: department.id.toString(),
        label: department.name,
      }))
    }
    return []
  }, [departmentsQuery.data])

  const institutions = useMemo(() => {
    if (institutionsQuery.data) {
      return institutionsQuery.data.map((institution) => ({
        value: institution.id.toString(),
        label: institution.name,
      }))
    }
    return []
  }, [institutionsQuery.data])

  const interests = useMemo(() => {
    if (interestsQuery.data) {
      return interestsQuery.data.map((interest) => ({
        value: interest.id.toString(),
        label: interest.name,
      }))
    }
    return []
  }, [interestsQuery.data])

  // A failed request must not leave the previous results on screen
  // Nor may the previous results (kept as placeholder) pass for those of another view or search
  const view = projectsView(searchQuery)
  const generalSearch = searchQuery.get('generalSearch') ?? ''
  const viewAndSearch = `${view}?${generalSearch}`
  const loadedViewAndSearch = useRef(viewAndSearch)
  // Only once its own results arrive: a failed search has none, and the older ones come back on retry
  if (projectsQuery.data !== undefined && !projectsQuery.isPlaceholderData)
    loadedViewAndSearch.current = viewAndSearch
  const isStale = projectsQuery.isPlaceholderData && loadedViewAndSearch.current !== viewAndSearch
  const projects = projectsQuery.isError || isStale ? undefined : projectsQuery.data

  const searchTooShort = generalSearch.length > 0 && generalSearch.length < 3

  const totalPages = projects?.projectCount ? Math.ceil(projects.projectCount / projectsPerPage) : 1
  const canCreate = errorCurrentUser === null && currentUser?.isEmailVerified === true
  // Filters beyond the view's own parameters (the view itself and the sort aren't filters).
  // On the plain list (no recognized view) requestState and isFavorite do filter.
  const filterParams = [
    'generalSearch',
    'university',
    'facility',
    'department',
    'interest',
    'user',
    'type',
    'isDown',
    'dateFrom',
    ...(view === 'all' ? ['requestState', 'isFavorite'] : []),
  ]
  const hasFilters = filterParams.some((name) => searchQuery.has(name))
  // From the no-results state: back to the view's results, so the search goes too
  const clearFilters = () => Url.removeUrlParams(router, pathname, searchQuery, filterParams)

  const firstShown = (currentPage - 1) * projectsPerPage + 1
  const lastShown = Math.min(currentPage * projectsPerPage, projects?.projectCount ?? 0)

  return (
    <>
      <ProjectsHeader
        view={view}
        count={projects?.projectCount}
        isLoading={projectsQuery.isPending || isStale}
        hasFilters={hasFilters}
        canCreate={canCreate}
      />
      <ProjectFilterBar
        sortAttributes={sortAttributes}
        institutions={institutions}
        facilities={facilities}
        departments={departments}
        interests={interests}
        // The previous filters' count is no answer for the new ones
        count={projectsQuery.isPlaceholderData ? undefined : projects?.projectCount}
      />
      {projectsQuery.isError ? (
        <ErrorState
          title="No se pudieron cargar los proyectos"
          description={
            searchTooShort
              ? 'La búsqueda debe tener al menos 3 caracteres.'
              : 'Revisa tu conexión y vuelve a intentarlo.'
          }
          onRetry={searchTooShort ? undefined : () => projectsQuery.refetch()}
        />
      ) : (
        <ProjectsList
          projects={projects?.projects}
          view={view}
          hasFilters={hasFilters}
          onClearFilters={clearFilters}
        />
      )}
      {totalPages > 1 && (
        <Group justify="space-between" mt="md" gap="sm">
          <Text c="dimmed" size="sm">
            Mostrando {firstShown}–{lastShown} de {projects?.projectCount}
          </Text>
          <Pagination
            value={currentPage}
            total={totalPages}
            getControlProps={(control) => {
              if (control === 'previous') return { 'aria-label': 'Página anterior' }
              if (control === 'next') return { 'aria-label': 'Página siguiente' }
              return {}
            }}
            onChange={(page) => {
              setCurrentPage(page)
            }}
          />
        </Group>
      )}
    </>
  )
}

export default ProjectsPage
