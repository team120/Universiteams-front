'use client'
import React, { useState, useMemo, useEffect, useRef } from 'react'
import { NextPage } from 'next'
import { useSearchParams } from 'next/navigation'
import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { Alert, Center, Pagination } from '@mantine/core'

import { CurrentUserQueryOptions } from '@/services/currentUser'
import { DepartmentsQueryKey, ResearchDepartments } from '@/services/departments'
import { Facilities, FacilitiesQueryKey } from '@/services/facilities'
import { Institutions } from '@/services/institutions'
import { Interests } from '@/services/interests'
import { GetUsersInput, Users, UsersQueryKey } from '@/services/users'

import Filter from '@/components/Common/Filter/Filter'
import Interest from '@/entities/Interest'
import UserFilterContent from '@/components/User/UserFilterContent'
import UserList from '@/components/User/UserList'
import { UserSortAttribute } from '@/entities/User/UserInList'
import ResearchDepartment from '@/entities/ResearchDepartment'
import Institution from '@/entities/Institution'
import { Order } from '@/entities/HelpTypes/Order'
import Facility from '../../../entities/Facility/Facility'

const UsersPage: NextPage = () => {
  const usersPerPage = 5
  const [currentPage, setCurrentPage] = useState(1)

  const { data: currentUser, error: errorCurrentUser } = useQuery(
    CurrentUserQueryOptions.currentUser()
  )

  const sortAttributes = useMemo(
    () => [{ value: UserSortAttribute.LastName, label: 'apellido' }],
    [errorCurrentUser, currentUser]
  )

  const searchQuery = useSearchParams()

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
    queryKey: ['institutions'],
    queryFn: Institutions.getInstitutions,
  })

  const userParams: GetUsersInput = {
    generalSearchTerm: searchQuery.get('generalSearch') ?? undefined,
    interestIds: searchQuery.getAll('interest').map((id: string) => +id),
    institutionId: searchQuery.get('university') ? +searchQuery.get('university')! : undefined,
    facilityId: searchQuery.get('facility') ? +searchQuery.get('facility')! : undefined,
    researchDepartmentId: searchQuery.get('department')
      ? +searchQuery.get('department')!
      : undefined,
    sortBy: searchQuery.get('sortBy') as UserSortAttribute | undefined,
    order: searchQuery.get('order') as Order | undefined,
    offset: (currentPage - 1) * usersPerPage,
    limit: usersPerPage,
  }

  const usersQuery = useQuery(
    queryOptions({
      queryKey: [UsersQueryKey, userParams, currentPage, usersPerPage],
      // The signal cancels a search's request once the next one replaces it
      queryFn: ({ signal }) => Users.getUsers(userParams, signal),
      placeholderData: keepPreviousData,
    })
  )

  const interestsQuery = useQuery({
    queryKey: ['interests'],
    queryFn: Interests.getInterests,
  })

  const interests = useMemo(() => {
    if (interestsQuery.data) {
      return interestsQuery.data.map((interest: Interest) => ({
        value: interest.id.toString(),
        label: interest.name,
      }))
    }
    return []
  }, [interestsQuery.data])

  const facilities = useMemo(() => {
    if (facilitiesQuery.data) {
      return facilitiesQuery.data.map((facility: Facility) => ({
        value: facility.id.toString(),
        label: facility.name,
      }))
    }
    return []
  }, [facilitiesQuery.data])

  const departments = useMemo(() => {
    if (departmentsQuery.data) {
      return departmentsQuery.data.map((department: ResearchDepartment) => ({
        value: department.id.toString(),
        label: department.name,
      }))
    }
    return []
  }, [departmentsQuery.data])

  const institutions = useMemo(() => {
    if (institutionsQuery.data) {
      return institutionsQuery.data.map((institution: Institution) => ({
        value: institution.id.toString(),
        label: institution.name,
      }))
    }
    return []
  }, [institutionsQuery.data])

  // A failed request must not leave the previous results on screen
  // Nor may the previous results (kept as placeholder) pass for those of another search
  const generalSearch = searchQuery.get('generalSearch') ?? ''
  const loadedSearch = useRef(generalSearch)
  // Only once its own results arrive: a failed search has none, and the older ones could come back
  if (usersQuery.data !== undefined && !usersQuery.isPlaceholderData)
    loadedSearch.current = generalSearch
  const isStale = usersQuery.isPlaceholderData && loadedSearch.current !== generalSearch
  const users = usersQuery.isError || isStale ? undefined : usersQuery.data

  const searchTooShort = generalSearch.length > 0 && generalSearch.length < 3

  const totalPages = users?.usersCount ? Math.ceil(users.usersCount / usersPerPage) : 1

  return (
    <>
      <Filter
        // No count while a search loads: "Sin resultados" would be a wrong answer
        counter={isStale ? undefined : (users?.usersCount ?? 0)}
        content={
          <UserFilterContent
            sortAttributes={sortAttributes}
            interests={interests}
            institutions={institutions}
            facilities={facilities}
            departments={departments}
          />
        }>
        {usersQuery.isError ? (
          <Alert color="red" title="No se pudieron cargar los usuarios">
            {searchTooShort && 'La búsqueda debe tener al menos 3 caracteres.'}
          </Alert>
        ) : (
          <UserList users={users?.users} />
        )}
        {totalPages > 1 && (
          <Center>
            <Pagination
              value={currentPage}
              total={totalPages}
              onChange={(page) => {
                setCurrentPage(page)
              }}
            />
          </Center>
        )}
      </Filter>
    </>
  )
}

export default UsersPage
