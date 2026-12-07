import React from 'react'
import { ActionIcon, Burger, Center, Container, Group, UnstyledButton } from '@mantine/core'
import { IconSunMoon } from '@tabler/icons-react'

import Logo from '@/components/Common/Logo/Logo'
import SearchBar from '@/components/Common/SearchBar/SearchBar'
import { useRouter } from 'next/navigation'
import useSidebarStore from '../useSidebarStore'

interface HeaderProps {
  showNavAndSearch: boolean
  toggleColorScheme: () => void
}

const Header = (props: HeaderProps) => {
  const router = useRouter()
  const { opened, toggle } = useSidebarStore((state) => ({
    opened: state.opened,
    toggle: state.toggle,
  }))

  return (
    <>
      <Group ml={15} h="100%" gap="xs" wrap="nowrap">
        {props.showNavAndSearch && (
          <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
        )}
        <UnstyledButton
          onClick={() => router.push('/')}
          aria-label="Universiteams Icon"
          style={{ display: 'flex', flexShrink: 0 }}>
          <Logo size={28} fontSize={18} compact />
        </UnstyledButton>
        <ActionIcon
          variant="filled"
          color="orange.4"
          aria-label="Toggle dark/light theme"
          onClick={props.toggleColorScheme}>
          <IconSunMoon style={{ width: '70%', height: '70%' }} stroke={1.5} />
        </ActionIcon>
        {props.showNavAndSearch && (
          <Container fluid style={{ flex: 1, minWidth: 0 }}>
            <Center>
              <SearchBar />
            </Center>
          </Container>
        )}
      </Group>
    </>
  )
}

export default Header
