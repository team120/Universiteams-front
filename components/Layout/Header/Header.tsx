import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSelectedLayoutSegment } from 'next/navigation'
import { ActionIcon, Burger, Container, Group, CloseButton } from '@mantine/core'
import { useHotkeys, useMediaQuery } from '@mantine/hooks'
import { IconSearch } from '@tabler/icons-react'

import { useQuery } from '@tanstack/react-query'

import { CurrentUserQueryOptions } from '@/services/currentUser'
import Logo from '@/components/Common/Logo/Logo'
import SearchBar from '@/components/Common/SearchBar/SearchBar'
import { phoneQuery } from '../phoneQuery'
import useSidebarStore from '../useSidebarStore'
import AccountMenu from './AccountMenu'

interface HeaderProps {
  showNavAndSearch: boolean
}

const Header = (props: HeaderProps) => {
  const { opened, open } = useSidebarStore((state) => ({
    opened: state.opened,
    open: state.open,
  }))
  const isPhone = useMediaQuery(phoneQuery, false, {
    getInitialValueInEffect: false,
  })
  const { data: currentUser } = useQuery({
    ...CurrentUserQueryOptions.currentUser(),
    // Pages without navigation don't ask who the user is
    enabled: props.showNavAndSearch,
  })
  // The catalog has its own search: this one looks in the app's projects, which aren't there
  const hasSearch = useSelectedLayoutSegment() !== 'catalog'
  const [searchOpen, setSearchOpen] = useState(false)
  // Back to the desktop size: the search starts closed the next time the viewport is a phone
  useEffect(() => {
    if (!isPhone) setSearchOpen(false)
  }, [isPhone])
  const phoneSearchRef = useRef<HTMLDivElement>(null)
  const openSearch = () => {
    setSearchOpen(true)
    // The box is mounted but hidden until now: focus it once it shows
    setTimeout(() => phoneSearchRef.current?.querySelector('input')?.focus())
  }
  // Escape closes the full-width search
  useHotkeys([['Escape', () => setSearchOpen(false)]], [], true)

  const logo = (
    <Link
      href="/"
      aria-label="Universiteams, ir al inicio"
      style={{ display: 'flex', flexShrink: 0 }}>
      <Logo size={28} fontSize={18} compact hideWordmark={isPhone && !currentUser} />
    </Link>
  )

  // Pages without navigation: only the logo
  if (!props.showNavAndSearch) {
    return (
      <Group ml={15} h="100%" gap="xs" wrap="nowrap">
        {logo}
      </Group>
    )
  }

  // The phone's search stays mounted (hidden) while closed, so closing it keeps what was typed
  // and its pending change still reaches the URL
  const phoneSearch = isPhone && hasSearch && (
    <div
      ref={phoneSearchRef}
      style={{
        display: searchOpen ? 'flex' : 'none',
        flex: 1,
        minWidth: 0,
        gap: 'var(--mantine-spacing-xs)',
      }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <SearchBar fullWidth />
      </div>
      <CloseButton aria-label="Cerrar búsqueda" onClick={() => setSearchOpen(false)} />
    </div>
  )

  // Phones with the search open: the search takes the whole bar. The rest is hidden, not
  // unmounted, so the search box keeps its place in the tree
  const hideBar = isPhone && hasSearch && searchOpen

  return (
    <Group mx={15} h="100%" gap="xs" wrap="nowrap">
      <div style={{ display: hideBar ? 'none' : 'contents' }}>
        {/* Opens the navigation drawer, which has its own "Cerrar menú" */}
        <Burger
          opened={false}
          onClick={open}
          hiddenFrom="sm"
          size="sm"
          aria-label="Abrir menú"
          aria-expanded={opened}
        />
        {logo}
        {!isPhone && (
          <Container
            fluid
            style={{ flex: 1, minWidth: 0, display: 'flex', justifyContent: 'center' }}>
            {hasSearch && <SearchBar />}
          </Container>
        )}
        {isPhone && (
          <>
            <div style={{ flex: 1 }} />
            {hasSearch && (
              <ActionIcon variant="subtle" aria-label="Buscar" onClick={openSearch}>
                <IconSearch size={20} />
              </ActionIcon>
            )}
          </>
        )}
        <AccountMenu compact={isPhone} />
      </div>
      {phoneSearch}
    </Group>
  )
}

export default Header
