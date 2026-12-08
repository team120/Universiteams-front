import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ActionIcon,
  Avatar,
  Button,
  Group,
  Menu,
  SegmentedControl,
  Text,
  Tooltip,
  UnstyledButton,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconDoorExit, IconEdit, IconMoon, IconSun } from '@tabler/icons-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { CurrentUserQueryOptions } from '@/services/currentUser'
import { Account } from '@/services/account'

interface AccountMenuProps {
  // Phones: the avatar alone, and for a visitor the dark mode button and "Iniciar Sesión"
  compact: boolean
}

// First letters of the first two words of the name
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')

// The right end of the top bar: the account menu of a logged-in user, or the visitor's links
const AccountMenu = ({ compact }: AccountMenuProps) => {
  const { data: currentUser, isPending } = useQuery(CurrentUserQueryOptions.currentUser())
  const router = useRouter()
  const queryClient = useQueryClient()
  const { setColorScheme } = useMantineColorScheme()
  const computedColorScheme = useComputedColorScheme('light')
  const isDark = computedColorScheme === 'dark'

  const logoutMutation = useMutation({
    mutationFn: () => Account.logout(),
    onSuccess: () => {
      // Otherwise the cached user still looks logged in, and the login page redirects to the profile.
      // Resetting refetches it into the logged-out (401) state the rest of the app handles
      queryClient.resetQueries({ queryKey: CurrentUserQueryOptions.currentUser().queryKey })
      router.push('/account/login')
    },
    onError: (error) => {
      console.error(error)
      notifications.show({
        title: 'Error',
        message: 'No se pudo cerrar sesión. Intente mas tarde.',
        color: 'red',
      })
    },
  })

  // Nothing until we know whether the visitor is logged in, so the visitor's links don't flash
  if (isPending) return null

  if (!currentUser) {
    return (
      <Group gap={compact ? 4 : 'xs'} wrap="nowrap" style={{ flexShrink: 0 }}>
        <Tooltip label="Modo oscuro">
          <ActionIcon
            variant="default"
            aria-label="Modo oscuro"
            aria-pressed={isDark}
            onClick={() => setColorScheme(isDark ? 'light' : 'dark')}>
            {isDark ? <IconSun size={18} stroke={1.5} /> : <IconMoon size={18} stroke={1.5} />}
          </ActionIcon>
        </Tooltip>
        <Button
          component={Link}
          href="/account/login"
          size={compact ? 'compact-sm' : 'sm'}
          variant={compact ? 'filled' : 'default'}>
          Iniciar Sesión
        </Button>
        {!compact && (
          <Button component={Link} href="/account/register">
            Crear cuenta
          </Button>
        )}
      </Group>
    )
  }

  // Touch targets of at least 44 px on phones
  const itemStyle = compact ? { minHeight: 44 } : undefined

  return (
    <Menu position="bottom-end" width={240} shadow="md">
      <Menu.Target>
        <UnstyledButton
          aria-label={`Cuenta de ${currentUser.user}`}
          style={{ flexShrink: 0, borderRadius: 'var(--mantine-radius-xl)' }}>
          <Group gap="xs" wrap="nowrap" pr={compact ? 0 : 'xs'}>
            <Avatar radius="xl" color="blue" size="md">
              {initialsOf(currentUser.user)}
            </Avatar>
            {!compact && (
              <Text size="sm" fw={500} maw={160} truncate>
                {currentUser.user}
              </Text>
            )}
          </Group>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{currentUser.user}</Menu.Label>
        <Menu.Item
          component={Link}
          style={itemStyle}
          href="/account/profile"
          leftSection={<IconEdit size={16} stroke={1.5} />}>
          Editar Perfil
        </Menu.Item>
        <Menu.Divider />
        <Menu.Label id="account-menu-appearance">Apariencia</Menu.Label>
        <div style={{ padding: '0 var(--mantine-spacing-sm) var(--mantine-spacing-xs)' }}>
          <SegmentedControl
            fullWidth
            size="xs"
            aria-labelledby="account-menu-appearance"
            value={computedColorScheme}
            onChange={(value) => setColorScheme(value === 'dark' ? 'dark' : 'light')}
            data={[
              { value: 'light', label: 'Claro' },
              { value: 'dark', label: 'Oscuro' },
            ]}
          />
        </div>
        <Menu.Divider />
        <Menu.Item
          color="red"
          style={itemStyle}
          leftSection={<IconDoorExit size={16} stroke={1.5} />}
          onClick={() => logoutMutation.mutate()}>
          Cerrar Sesión
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}

export default AccountMenu
