import React, { ChangeEvent, useEffect } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Select, Stack, Grid, ActionIcon, Switch, MultiSelect } from '@mantine/core'
import { DateInput } from '@mantine/dates'
import dayjs from 'dayjs'
import { useForm } from '@mantine/form'
import { useMediaQuery } from '@mantine/hooks'

import { IconArrowUp, IconArrowDown } from '@tabler/icons-react'
import Theme from 'src/app/theme'

import { Order } from '@/entities/HelpTypes/Order'
import SelectItem from '@/entities/HelpTypes/SelectItem'
import { Url } from '@/services/url'
import { dependentFilterParams, effectiveSort, originOptions } from './projectFilters'

// Lines up with its field by the left edge. Centered, the default, it can be placed before it has its
// width, and then it widens a phone's page
const comboboxProps = { position: 'bottom-start' } as const

interface ProjectFilterContentProps {
  sortAttributes: SelectItem[]
  institutions: SelectItem[]
  facilities: SelectItem[]
  departments: SelectItem[]
  interests: SelectItem[]
}

const ProjectFilterContent = (props: ProjectFilterContentProps) => {
  const form = useForm({
    initialValues: {
      generalSearch: '',
      sortBy: '',
      order: '' as Order,
      university: '',
      facility: '',
      department: '',
      interests: [] as string[],
      type: '',
      origin: '',
      isDown: false,
      dateFrom: null as Date | null,
    },
  })

  const searchQuery = useSearchParams()

  useEffect(() => {
    form.setValues({
      generalSearch: searchQuery.get('generalSearch') ?? '',
      sortBy: searchQuery.get('sortBy') ?? '',
      order: (searchQuery.get('order') as Order) ?? '',
      university: searchQuery.get('university') ?? '',
      facility: searchQuery.get('facility') ?? '',
      department: searchQuery.get('department') ?? '',
      interests: searchQuery.getAll('interest') ?? [],
      type: searchQuery.get('type') ?? '',
      origin: searchQuery.get('origin') ?? '',
      isDown: searchQuery.get('isDown') === 'true',
      dateFrom: searchQuery.get('dateFrom') ? new Date(searchQuery.get('dateFrom')!) : null,
    })
  }, [searchQuery])

  const router = useRouter()
  const pathname = usePathname()

  const handleSortByChange = (value: string | null) => {
    Url.setUrlParam(router, pathname, searchQuery, 'sortBy', value)
  }

  const handleUniversityChange = (value: string | null) => {
    Url.setUrlParam(
      router,
      pathname,
      searchQuery,
      'university',
      value,
      dependentFilterParams.university
    )
  }

  const handleFacilityChange = (value: string | null) => {
    Url.setUrlParam(
      router,
      pathname,
      searchQuery,
      'facility',
      value,
      dependentFilterParams.facility
    )
  }

  const handleDepartmentChange = (value: string | null) => {
    Url.setUrlParam(router, pathname, searchQuery, 'department', value)
  }

  const handleInterestsChange = (value: string[]) => {
    Url.replaceArrayInUrl(router, pathname, searchQuery, 'interest', value)
  }

  const handleTypeChange = (value: string | null) => {
    Url.setUrlParam(router, pathname, searchQuery, 'type', value)
  }

  const handleOriginChange = (value: string | null) => {
    Url.setUrlParam(router, pathname, searchQuery, 'origin', value)
  }

  const handleIsDownChange = (event: ChangeEvent<HTMLInputElement>) => {
    Url.setUrlParam(
      router,
      pathname,
      searchQuery,
      'isDown',
      event.target.checked ? 'true' : 'false'
    )
  }

  // DateInput gives 'YYYY-MM-DD' (local day); the URL keeps the ISO string
  const handleDateInputChange = (value: string | null) => {
    Url.setUrlParam(
      router,
      pathname,
      searchQuery,
      'dateFrom',
      value ? dayjs(value).toISOString() : null
    )
  }

  // The order the API applies, also when the URL has none
  const order = effectiveSort(searchQuery).order

  const handleOrderChange = () => {
    const value = order === Order.ASC ? Order.DESC : Order.ASC
    Url.setUrlParam(router, pathname, searchQuery, 'order', value)
  }

  const isMobile = useMediaQuery(`(max-width: ${Theme.breakpoints?.lg})`)

  return (
    <>
      <form>
        <Stack gap="xs" ml={isMobile ? 'xs' : 0} mr={isMobile ? 'xs' : 0}>
          <Grid align="flex-end">
            <Grid.Col span="auto">
              <Select
                comboboxProps={comboboxProps}
                label="Ordenar por"
                placeholder='Ej: "nombre"'
                data={[{ value: '', label: '' }].concat(
                  props.sortAttributes.map((attr) => ({
                    value: attr.value,
                    label: attr.label,
                  }))
                )}
                clearable
                searchable
                value={form.values.sortBy || null}
                onChange={handleSortByChange}
              />
            </Grid.Col>
            <Grid.Col span={2}>
              <ActionIcon
                variant="transparent"
                aria-label={order === Order.ASC ? 'Orden ascendente' : 'Orden descendente'}
                onClick={handleOrderChange}>
                {order === Order.ASC ? <IconArrowUp /> : <IconArrowDown />}
              </ActionIcon>
            </Grid.Col>
          </Grid>

          <Select
            comboboxProps={comboboxProps}
            label="Universidad"
            placeholder='Ej: "UTN"'
            data={[{ value: '', label: '' }].concat(
              props.institutions.map((attr) => ({
                value: attr.value,
                label: attr.label,
              }))
            )}
            clearable
            searchable
            value={form.values.university || null}
            onChange={handleUniversityChange}
          />

          <Select
            comboboxProps={comboboxProps}
            label="Regional"
            placeholder='Ej: "Regional Buenos Aires"'
            data={[{ value: '', label: '' }].concat(
              props.facilities.map((attr) => ({
                value: attr.value,
                label: attr.label,
              }))
            )}
            clearable
            searchable
            value={form.values.facility || null}
            onChange={handleFacilityChange}
            disabled={!form.values.university}
          />

          <Select
            comboboxProps={comboboxProps}
            label="Departamento"
            placeholder='Ej: "Ingeniería En Sistemas"'
            data={[{ value: '', label: '' }].concat(
              props.departments.map((attr) => ({
                value: attr.value,
                label: attr.label,
              }))
            )}
            clearable
            searchable
            value={form.values.department || null}
            onChange={handleDepartmentChange}
            disabled={!form.values.facility}
          />

          <MultiSelect
            comboboxProps={comboboxProps}
            label="Intereses"
            placeholder={form.values.interests.length === 0 ? 'Ej: "Inteligencia Artificial"' : ''}
            data={[{ value: '', label: '' }].concat(
              props.interests.map((attr) => ({
                value: attr.value,
                label: attr.label,
              }))
            )}
            clearable
            searchable
            value={form.values.interests}
            onChange={handleInterestsChange}
          />

          <Select
            comboboxProps={comboboxProps}
            label="Tipo"
            placeholder='Ej: "Formal"'
            data={['', 'Formal', 'Informal']}
            clearable
            searchable
            value={form.values.type || null}
            onChange={handleTypeChange}
          />

          <Select
            comboboxProps={comboboxProps}
            label="Origen"
            placeholder='Ej: "Fuentes públicas"'
            data={originOptions}
            clearable
            value={form.values.origin || null}
            onChange={handleOriginChange}
          />

          <Switch
            checked={form.values.isDown}
            onChange={handleIsDownChange}
            label="Finalizados o descontinuados"
            mt="xs"
          />

          <DateInput
            label="Creados desde"
            clearable
            placeholder='Ej: "Febrero 15, 2024"'
            value={form.values.dateFrom}
            onChange={handleDateInputChange}
          />
        </Stack>
      </form>
    </>
  )
}

export default ProjectFilterContent
