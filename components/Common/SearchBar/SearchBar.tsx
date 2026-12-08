import React, { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CloseButton, TextInput } from '@mantine/core'

import { IconSearch } from '@tabler/icons-react'
import { Url } from '@/services/url'

interface SearchBarProps {
  // Take the whole width of the parent (the phone's full-width search)
  fullWidth?: boolean
}

const SearchBar = ({ fullWidth = false }: SearchBarProps) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchQuery = useSearchParams()

  // Start from the URL, so shared or reloaded search links keep their search
  const [generalSearch, setGeneralSearch] = useState(searchQuery.get('generalSearch') ?? '')
  // Last value this box wrote to the URL, to tell its own URL changes from outside ones
  const lastPushed = useRef<string | null>(null)

  const targetPath = pathname === '/users' ? '/users' : '/projects'

  // Debounce on the box text itself, so retyping a value that was cleared by the URL still pushes
  useEffect(() => {
    const timeout = setTimeout(() => {
      const trimmedSearchQuery = generalSearch.trim()
      if (trimmedSearchQuery === (searchQuery.get('generalSearch') ?? '')) return
      lastPushed.current = trimmedSearchQuery
      if (trimmedSearchQuery === '') {
        Url.removeUrlParam(router, pathname, searchQuery, 'generalSearch')
        return
      }

      Url.setUrlParam(router, targetPath, searchQuery, 'generalSearch', generalSearch)
    }, 400)
    return () => clearTimeout(timeout)
  }, [generalSearch])

  // Follow the URL when it changes under the mounted box (links, back/forward),
  // but not when the change is this box's own push: the user may have typed more since
  const urlGeneralSearch = searchQuery.get('generalSearch') ?? ''
  useEffect(() => {
    if (urlGeneralSearch === lastPushed.current) return
    lastPushed.current = null
    setGeneralSearch((current) =>
      current.trim() === urlGeneralSearch ? current : urlGeneralSearch
    )
  }, [urlGeneralSearch])

  useEffect(() => {
    if (pathname !== '/projects' && pathname !== '/users') {
      setGeneralSearch('')
    }
  }, [pathname])

  return (
    <>
      <TextInput
        placeholder={`Buscar ${pathname === '/users' ? 'usuarios' : 'proyectos'}`}
        style={{
          width: fullWidth ? '100%' : '55vw',
          // Shrinks with the header on phones, so the logo keeps its room
          maxWidth: '100%',
        }}
        value={generalSearch}
        onChange={(event) => setGeneralSearch(event.currentTarget.value)}
        autoFocus={fullWidth}
        leftSection={<IconSearch size={16} />}
        rightSectionPointerEvents="all"
        rightSection={
          <CloseButton
            aria-label="Limpiar búsqueda"
            onClick={() => {
              setGeneralSearch('')
            }}
            style={{ display: generalSearch ? undefined : 'none' }}
          />
        }
      />
    </>
  )
}

export default SearchBar
