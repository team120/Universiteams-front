import React, { useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button, Drawer, Group, Menu, Popover, Stack, Switch } from '@mantine/core'
import { DateInput } from '@mantine/dates'
import { useMediaQuery } from '@mantine/hooks'
import { IconChevronDown, IconFilter, IconX } from '@tabler/icons-react'
import dayjs from 'dayjs'

import { Order } from '@/entities/HelpTypes/Order'
import SelectItem from '@/entities/HelpTypes/SelectItem'
import { ProjectSortAttribute } from '@/entities/Project/ProjectInList'
import { Url } from '@/services/url'
import { phoneQuery } from '@/components/Layout/phoneQuery'
import ProjectFilterContent from './ProjectFilterContent'
import {
  dependentFilterParams,
  effectiveSort,
  originOptions,
  projectBarFilterParams,
} from './projectFilters'
import styles from './ProjectFilterBar.module.css'

const typeOptions: SelectItem[] = [
  { value: 'Formal', label: 'Formal' },
  { value: 'Informal', label: 'Informal' },
]

interface FilterChipProps extends React.ComponentPropsWithRef<'button'> {
  active?: boolean
}

const FilterChip = ({ active, children, ...others }: FilterChipProps) => (
  <button
    type="button"
    data-testid="project-filter-chip"
    data-active={active || undefined}
    className={styles.chip}
    {...others}>
    {children}
  </button>
)

const Chevron = () => <IconChevronDown size={12} aria-hidden />

interface SingleFilterMenuProps {
  label: string
  options: SelectItem[]
  value: string | null
  // The option that removes the filter: "Todas" or "Todos"
  allLabel: string
  // Shown instead of the options while the filter can't be used yet
  disabledHint?: string
  onChange: (value: string | null) => void
}

const SingleFilterMenu = (props: SingleFilterMenuProps) => {
  const selected = props.options.find((option) => option.value === props.value)
  return (
    <Menu position="bottom-start" shadow="md">
      <Menu.Target>
        <FilterChip active={!!props.value}>
          {props.value ? `${props.label}: ${selected?.label ?? '…'}` : props.label}
          <Chevron />
        </FilterChip>
      </Menu.Target>
      <Menu.Dropdown className={styles.dropdown}>
        {props.disabledHint ? (
          <Menu.Item disabled>{props.disabledHint}</Menu.Item>
        ) : (
          <Menu.RadioGroup
            value={props.value ?? ''}
            onChange={(value) => props.onChange(value || null)}>
            <Menu.RadioItem data-testid="project-filter-option" value="" closeMenuOnClick>
              {props.allLabel}
            </Menu.RadioItem>
            {props.options.map((option) => (
              <Menu.RadioItem
                data-testid="project-filter-option"
                key={option.value}
                value={option.value}
                closeMenuOnClick>
                {option.label}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        )}
      </Menu.Dropdown>
    </Menu>
  )
}

interface ProjectFilterBarProps {
  sortAttributes: SelectItem[]
  institutions: SelectItem[]
  facilities: SelectItem[]
  departments: SelectItem[]
  interests: SelectItem[]
  // Projects that match the filters, for the sheet's button; undefined while loading
  count?: number
}

const ProjectFilterBar = (props: ProjectFilterBarProps) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchQuery = useSearchParams()
  const isPhone = useMediaQuery(phoneQuery, false, { getInitialValueInEffect: false })
  const [sheetOpened, setSheetOpened] = useState(false)
  // The interests checked while their menu is open: the URL may not have caught up with the last
  // check yet, and the next one must add to it, not to the URL's older list
  const [checkedInterests, setCheckedInterests] = useState<string[] | null>(null)

  const setParam = (name: string, value: string | null) =>
    Url.setUrlParam(router, pathname, searchQuery, name, value, dependentFilterParams[name])
  const removeParams = (names: string[]) =>
    Url.removeUrlParams(router, pathname, searchQuery, names)
  const clearFilters = () => removeParams(projectBarFilterParams)

  const university = searchQuery.get('university')
  const facility = searchQuery.get('facility')
  const department = searchQuery.get('department')
  const interests = searchQuery.getAll('interest')
  const type = searchQuery.get('type')
  const origin = searchQuery.get('origin')
  const isDown = searchQuery.get('isDown') === 'true'
  const dateFrom = searchQuery.get('dateFrom')
  const { sortBy, order } = effectiveSort(searchQuery)

  const labelOf = (options: SelectItem[], value: string) =>
    options.find((option) => option.value === value)?.label
  const withValue = (label: string, value?: string) => (value ? `${label}: ${value}` : label)

  // One entry per applied filter: the phone's removable chips, and the count on "Filtros"
  const applied: { label: string; params: string[] }[] = [
    ...(university
      ? [
          {
            label: withValue('Universidad', labelOf(props.institutions, university)),
            params: ['university', ...dependentFilterParams.university],
          },
        ]
      : []),
    ...(facility
      ? [
          {
            label: withValue('Regional', labelOf(props.facilities, facility)),
            params: ['facility', ...dependentFilterParams.facility],
          },
        ]
      : []),
    ...(department
      ? [
          {
            label: withValue('Departamento', labelOf(props.departments, department)),
            params: ['department'],
          },
        ]
      : []),
    ...(interests.length > 0
      ? [{ label: `Intereses · ${interests.length}`, params: ['interest'] }]
      : []),
    ...(type ? [{ label: `Tipo: ${type}`, params: ['type'] }] : []),
    ...(origin
      ? [{ label: withValue('Origen', labelOf(originOptions, origin)), params: ['origin'] }]
      : []),
    ...(isDown ? [{ label: 'Finalizados o descontinuados', params: ['isDown'] }] : []),
    ...(dateFrom
      ? [
          {
            label: `Creados desde: ${dayjs(dateFrom).format('DD/MM/YYYY')}`,
            params: ['dateFrom'],
          },
        ]
      : []),
  ]
  const hasFilters = projectBarFilterParams.some((name) => searchQuery.has(name))

  if (isPhone) {
    return (
      <>
        <div
          role="group"
          aria-label="Filtros"
          data-testid="project-filter-bar"
          className={`${styles.bar} ${styles.scrolling}`}>
          <FilterChip active={applied.length > 0} onClick={() => setSheetOpened(true)}>
            <IconFilter size={14} aria-hidden />
            {applied.length > 0 ? `Filtros · ${applied.length}` : 'Filtros'}
          </FilterChip>
          {applied.map((filter) => (
            <FilterChip
              key={filter.label}
              active
              aria-label={`Quitar filtro ${filter.label}`}
              onClick={() => removeParams(filter.params)}>
              {filter.label}
              <IconX size={12} aria-hidden />
            </FilterChip>
          ))}
        </div>
        <Drawer
          opened={sheetOpened}
          onClose={() => setSheetOpened(false)}
          position="bottom"
          size="85%"
          title="Filtros"
          classNames={{ content: styles.sheet, body: styles.sheetBody }}>
          <ProjectFilterContent
            sortAttributes={props.sortAttributes}
            institutions={props.institutions}
            facilities={props.facilities}
            departments={props.departments}
            interests={props.interests}
          />
          <Group className={styles.sheetFooter} grow preventGrowOverflow={false}>
            <Button variant="default" onClick={clearFilters}>
              Limpiar
            </Button>
            <Button onClick={() => setSheetOpened(false)}>
              {props.count === 0
                ? 'Sin resultados'
                : props.count === undefined
                  ? 'Ver proyectos'
                  : `Ver ${props.count} ${props.count === 1 ? 'proyecto' : 'proyectos'}`}
            </Button>
          </Group>
        </Drawer>
      </>
    )
  }

  // A field this visitor can't sort by (a shared link with "solicitudes", logged out) reads as the
  // default sort, but checks no item: picking any field, the default too, replaces it in the URL
  const sortLabel = labelOf(props.sortAttributes, sortBy)
  const shownSortLabel =
    sortLabel ?? labelOf(props.sortAttributes, ProjectSortAttribute.CreationDate)
  const arrow = order === Order.ASC ? '↑' : '↓'
  const moreCount = (isDown ? 1 : 0) + (dateFrom ? 1 : 0)

  return (
    <div role="group" aria-label="Filtros" data-testid="project-filter-bar" className={styles.bar}>
      <Menu position="bottom-start" shadow="md">
        <Menu.Target>
          <FilterChip>
            {shownSortLabel ? `Ordenar: ${shownSortLabel} ${arrow}` : `Ordenar ${arrow}`}
            <Chevron />
          </FilterChip>
        </Menu.Target>
        <Menu.Dropdown className={styles.dropdown}>
          <Menu.RadioGroup
            value={sortLabel ? sortBy : null}
            // Picking the field already applied keeps the URL, so its order doesn't change
            onChange={(value) => !(sortLabel && value === sortBy) && setParam('sortBy', value)}>
            {props.sortAttributes.map((attribute) => (
              <Menu.RadioItem
                data-testid="project-filter-option"
                key={attribute.value}
                value={attribute.value}
                closeMenuOnClick>
                {attribute.label}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
          <Menu.Divider />
          <Menu.RadioGroup value={order} onChange={(value) => setParam('order', value)}>
            <Menu.RadioItem data-testid="project-filter-option" value={Order.ASC} closeMenuOnClick>
              Ascendente
            </Menu.RadioItem>
            <Menu.RadioItem data-testid="project-filter-option" value={Order.DESC} closeMenuOnClick>
              Descendente
            </Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Dropdown>
      </Menu>

      <span className={styles.separator} aria-hidden />

      <SingleFilterMenu
        label="Universidad"
        allLabel="Todas"
        options={props.institutions}
        value={university}
        onChange={(value) => setParam('university', value)}
      />
      <SingleFilterMenu
        label="Regional"
        allLabel="Todas"
        options={props.facilities}
        value={facility}
        disabledHint={university ? undefined : 'Elige una universidad primero'}
        onChange={(value) => setParam('facility', value)}
      />
      <SingleFilterMenu
        label="Departamento"
        allLabel="Todos"
        options={props.departments}
        value={department}
        disabledHint={facility ? undefined : 'Elige una regional primero'}
        onChange={(value) => setParam('department', value)}
      />

      <Menu
        position="bottom-start"
        shadow="md"
        closeOnItemClick={false}
        onClose={() => setCheckedInterests(null)}>
        <Menu.Target>
          <FilterChip active={interests.length > 0}>
            {interests.length > 0 ? `Intereses · ${interests.length}` : 'Intereses'}
            <Chevron />
          </FilterChip>
        </Menu.Target>
        <Menu.Dropdown className={styles.dropdown}>
          {props.interests.length === 0 ? (
            <Menu.Item disabled>No hay intereses</Menu.Item>
          ) : (
            <Menu.CheckboxGroup
              value={checkedInterests ?? interests}
              onChange={(value) => {
                setCheckedInterests(value)
                Url.replaceArrayInUrl(router, pathname, searchQuery, 'interest', value)
              }}>
              {props.interests.map((interest) => (
                <Menu.CheckboxItem
                  data-testid="project-filter-option"
                  key={interest.value}
                  value={interest.value}>
                  {interest.label}
                </Menu.CheckboxItem>
              ))}
            </Menu.CheckboxGroup>
          )}
        </Menu.Dropdown>
      </Menu>

      <SingleFilterMenu
        label="Tipo"
        allLabel="Todos"
        options={typeOptions}
        value={type}
        onChange={(value) => setParam('type', value)}
      />

      <SingleFilterMenu
        label="Origen"
        allLabel="Todos"
        options={originOptions}
        value={origin}
        onChange={(value) => setParam('origin', value)}
      />

      <Popover position="bottom-start" shadow="md" returnFocus trapFocus>
        <Popover.Target>
          <FilterChip active={moreCount > 0}>
            {moreCount > 0 ? `Más filtros · ${moreCount}` : 'Más filtros'}
            <Chevron />
          </FilterChip>
        </Popover.Target>
        <Popover.Dropdown>
          <Stack gap="sm">
            <Switch
              label="Finalizados o descontinuados"
              checked={isDown}
              onChange={(event) =>
                setParam('isDown', event.currentTarget.checked ? 'true' : 'false')
              }
            />
            {/* The calendar stays inside the popover, so picking a day doesn't close it */}
            <DateInput
              label="Creados desde"
              placeholder='Ej: "Febrero 15, 2024"'
              clearable
              value={dateFrom ? new Date(dateFrom) : null}
              popoverProps={{ withinPortal: false }}
              onChange={(value) => setParam('dateFrom', value ? dayjs(value).toISOString() : null)}
            />
          </Stack>
        </Popover.Dropdown>
      </Popover>

      {hasFilters && (
        <Button variant="subtle" size="xs" onClick={clearFilters}>
          Limpiar filtros
        </Button>
      )}
    </div>
  )
}

export default ProjectFilterBar
