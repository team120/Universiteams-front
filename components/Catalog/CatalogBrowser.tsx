'use client'
import React, { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button, Group, Pagination, Select, Text, TextInput } from '@mantine/core'
import { useDebouncedCallback } from '@mantine/hooks'
import { IconSearch } from '@tabler/icons-react'
import EmptyState from '@/components/Common/EmptyState/EmptyState'
import { CatalogListItem, filterCatalog, statusLabels } from '../../utils/catalog/filters'
import { slugify } from '../../utils/catalog/slugify'
import CatalogProjectList from './CatalogProjectList'
import styles from './Catalog.module.css'

interface CatalogBrowserProps {
  projects: CatalogListItem[]
}

const projectsPerPage = 20
const filterNames = ['faculty', 'area', 'status', 'year'] as const
const filterLabels = {
  faculty: 'Facultad',
  area: 'Área',
  status: 'Estado',
  year: 'Año de inicio',
}

// The filters live in the URL, so a search can be shared and "back" returns to it. The History
// API instead of the router: nothing has to be asked to the server
const writeParams = (changes: Record<string, string | null>) => {
  const params = new URLSearchParams(window.location.search)
  params.delete('page')
  for (const [name, value] of Object.entries(changes)) {
    if (value) params.set(name, value)
    else params.delete(name)
  }
  const query = params.toString()
  window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
}

const facetOptions = (names: string[]) =>
  [...new Set(names)]
    .sort((a, b) => a.localeCompare(b, 'es'))
    .map((name) => ({ value: slugify(name), label: name }))

interface BrowserViewProps extends CatalogBrowserProps {
  params: URLSearchParams
}

const BrowserView = ({ projects, params }: BrowserViewProps) => {
  const urlText = params.get('q') ?? ''
  const [text, setText] = useState(urlText)
  const writtenText = useRef(urlText)
  const listRef = useRef<HTMLUListElement>(null)

  const writeText = useDebouncedCallback((value: string) => {
    writtenText.current = value
    writeParams({ q: value })
  }, 300)

  // The box follows the URL when something else changes it, e.g. the sidebar's link
  useEffect(() => {
    if (urlText === writtenText.current) return
    writtenText.current = urlText
    setText(urlText)
  }, [urlText])

  const options = {
    faculty: facetOptions(projects.map(({ faculty }) => faculty)),
    area: facetOptions(projects.map(({ area }) => area)),
    status: Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
    year: [...new Set(projects.map(({ startYear }) => String(startYear)))].sort().reverse(),
  }
  // A value that isn't an option (an old link) doesn't filter, as its select shows nothing
  const selected = Object.fromEntries(
    filterNames.map((name) => {
      const value = params.get(name)
      const exists = options[name].some(
        (option) => (typeof option === 'string' ? option : option.value) === value
      )
      return [name, exists ? value : null]
    })
  ) as Record<(typeof filterNames)[number], string | null>

  const results = filterCatalog(projects, { ...selected, text })
  const totalPages = Math.max(1, Math.ceil(results.length / projectsPerPage))
  const page = Math.min(Math.max(1, Math.trunc(Number(params.get('page'))) || 1), totalPages)
  const shown = results.slice((page - 1) * projectsPerPage, page * projectsPerPage)

  const clear = () => {
    writeText.cancel()
    writtenText.current = ''
    setText('')
    writeParams({ q: null, faculty: null, area: null, status: null, year: null })
  }

  const selectProps = (name: (typeof filterNames)[number]) => ({
    label: filterLabels[name],
    data: options[name],
    value: selected[name],
    onChange: (value: string | null) => writeParams({ [name]: value }),
    clearable: true,
    // Mantine hides it from keyboards and screen readers by default
    clearButtonProps: {
      'aria-label': `Quitar filtro: ${filterLabels[name]}`,
      'aria-hidden': false,
      tabIndex: 0,
    },
  })

  return (
    <div className={styles.section}>
      <div role="search" aria-label="Catálogo" className={styles.filters}>
        <TextInput
          className={styles.search}
          label="Buscar"
          placeholder="Tema, director o código"
          type="search"
          leftSection={<IconSearch size={16} aria-hidden />}
          value={text}
          onChange={(event) => {
            setText(event.currentTarget.value)
            writeText(event.currentTarget.value)
          }}
        />
        <Select
          placeholder="Todas"
          searchable
          nothingFoundMessage="Sin resultados"
          {...selectProps('faculty')}
        />
        <Select
          placeholder="Todas"
          searchable
          nothingFoundMessage="Sin resultados"
          {...selectProps('area')}
        />
        <Select placeholder="Todos" {...selectProps('status')} />
        <Select placeholder="Todos" {...selectProps('year')} />
      </div>
      <Text role="status" size="sm" c="dimmed" data-testid="catalog-count">
        {results.length} {results.length === 1 ? 'proyecto' : 'proyectos'}
      </Text>
      {results.length === 0 ? (
        <EmptyState
          icon={<IconSearch size={28} />}
          title="No hay proyectos con esa búsqueda"
          description="Prueba con otras palabras o quita algún filtro."
          action={
            <Button variant="default" onClick={clear}>
              Quitar filtros
            </Button>
          }
        />
      ) : (
        <CatalogProjectList ref={listRef} projects={shown} />
      )}
      {totalPages > 1 && (
        <Group justify="center">
          <Pagination
            value={page}
            total={totalPages}
            getControlProps={(control) => {
              if (control === 'previous') return { 'aria-label': 'Página anterior' }
              if (control === 'next') return { 'aria-label': 'Página siguiente' }
              return {}
            }}
            onChange={(newPage) => {
              writeParams({ page: newPage > 1 ? String(newPage) : null })
              listRef.current?.scrollIntoView()
              // Tab continues from the new page's first project, not from below the list
              listRef.current?.focus({ preventScroll: true })
            }}
          />
        </Group>
      )}
    </div>
  )
}

const BrowserWithParams = ({ projects }: CatalogBrowserProps) => (
  <BrowserView projects={projects} params={new URLSearchParams(useSearchParams())} />
)

// The static HTML can't know the query string, so it has the fallback: the unfiltered list
const CatalogBrowser = ({ projects }: CatalogBrowserProps) => (
  <Suspense fallback={<BrowserView projects={projects} params={new URLSearchParams()} />}>
    <BrowserWithParams projects={projects} />
  </Suspense>
)

export default CatalogBrowser
