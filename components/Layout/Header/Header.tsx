import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ActionIcon, Burger, Container, Group, CloseButton } from '@mantine/core'
import { useHotkeys, useMediaQuery } from '@mantine/hooks'
import { IconSearch } from '@tabler/icons-react'

import Logo from '@/components/Common/Logo/Logo'
import SearchBar from '@/components/Common/SearchBar/SearchBar'
import Theme from 'src/app/theme'
import useSidebarStore from '../useSidebarStore'
import AccountMenu from './AccountMenu'

interface HeaderProps {
  showNavAndSearch: boolean
}

const Header = (props: HeaderProps) => {
  const { opened, toggle } = useSidebarStore((state) => ({
    opened: state.opened,
    toggle: state.toggle,
  }))
  const isPhone = useMediaQuery(`(max-width: ${Theme.breakpoints?.sm})`, false, {
    getInitialValueInEffect: false,
  })
  const [searchOpen, setSearchOpen] = useState(false)
  // Back to the desktop size: the search starts closed the next time the viewport is a phone
  useEffect(() => {
    if (!isPhone) setSearchOpen(false)
  }, [isPhone])
  // Escape closes the full-width search
  useHotkeys([['Escape', () => setSearchOpen(false)]], [], true)

  const logo = (
    <Link
      href="/"
      aria-label="Universiteams, ir al inicio"
      style={{ display: 'flex', flexShrink: 0 }}>
      <Logo size={28} fontSize={18} compact />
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

  // Phones with the search open: the search takes the whole bar
  if (isPhone && searchOpen) {
    return (
      <Group mx={15} h="100%" gap="xs" wrap="nowrap">
        <div style={{ flex: 1, minWidth: 0 }}>
          <SearchBar fullWidth />
        </div>
        <CloseButton aria-label="Cerrar búsqueda" onClick={() => setSearchOpen(false)} />
      </Group>
    )
  }

  return (
    <Group mx={15} h="100%" gap="xs" wrap="nowrap">
      <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
      {logo}
      {isPhone ? (
        <>
          <div style={{ flex: 1 }} />
          <ActionIcon variant="subtle" aria-label="Buscar" onClick={() => setSearchOpen(true)}>
            <IconSearch size={20} />
          </ActionIcon>
        </>
      ) : (
        <Container
          fluid
          style={{ flex: 1, minWidth: 0, display: 'flex', justifyContent: 'center' }}>
          <SearchBar />
        </Container>
      )}
      <AccountMenu compact={isPhone} />
    </Group>
  )
}

export default Header
