import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { AppShell, Drawer, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'
import { useHotkeys, useMediaQuery } from '@mantine/hooks'

import Constants from 'utils/string/Constants'
import Theme from 'src/app/theme'
import Header from './Header/Header'
import Logo from '../Common/Logo/Logo'
import SplashLogo from '../Common/Loader/SplashLogo'
import Navbar from './Navbar/Navbar'
import useSidebarStore from './useSidebarStore'

interface Layout {
  children: React.ReactNode
}

const Layout = (props: Layout) => {
  const { opened, close } = useSidebarStore((state) => ({
    opened: state.opened,
    close: state.close,
  }))
  const pathName = usePathname()
  const isPhone = useMediaQuery(`(max-width: ${Theme.breakpoints?.sm})`, false, {
    getInitialValueInEffect: false,
  })
  const [unloaded, setUnloaded] = useState(true)
  // Back to the desktop size: the drawer closes, so it doesn't trap the focus behind the sidebar
  useEffect(() => {
    if (!isPhone) close()
  }, [isPhone, close])

  // Change between theme preferences
  const { setColorScheme } = useMantineColorScheme()
  const computedColorScheme = useComputedColorScheme('light')
  const toggleColorScheme = () => setColorScheme(computedColorScheme === 'dark' ? 'light' : 'dark')

  // Hotkeys
  useHotkeys([['mod+J', () => toggleColorScheme()]])

  useEffect(() => {
    setUnloaded(false)
  }, [])

  const layoutSet = () => {
    // Unloaded page
    if (unloaded) return <SplashLogo />

    // Validate pathname - Layout without navigation
    if (Constants.noNavbarRoutes.includes(pathName)) {
      return (
        <AppShell header={{ height: 60 }}>
          <AppShell.Header>
            <Header showNavAndSearch={false} />
          </AppShell.Header>
          <AppShell.Main>{props.children}</AppShell.Main>
        </AppShell>
      )
    }

    // Layout with navigation
    return (
      <AppShell
        header={{ height: 60 }}
        navbar={{ width: 220, breakpoint: 'sm', collapsed: { mobile: true } }}>
        <AppShell.Header>
          <Header showNavAndSearch={true} />
        </AppShell.Header>
        {/* Desktop: a fixed sidebar. Phones: the same navigation in a drawer, from the menu button */}
        {!isPhone && (
          <AppShell.Navbar>
            <Navbar />
          </AppShell.Navbar>
        )}
        <Drawer
          opened={opened}
          onClose={close}
          position="left"
          size={260}
          hiddenFrom="sm"
          title={<Logo size={28} fontSize={18} compact />}
          closeButtonProps={{ 'aria-label': 'Cerrar menú' }}>
          <Navbar onNavigate={close} />
        </Drawer>
        <AppShell.Main>{props.children}</AppShell.Main>
      </AppShell>
    )
  }

  return layoutSet()
}

export default Layout
