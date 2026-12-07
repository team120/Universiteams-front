import React from 'react'
import { Box, Stack, Text, Title } from '@mantine/core'

interface EmptyStateProps {
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
  // Heading level of the title, h2 by default
  titleOrder?: 1 | 2 | 3 | 4 | 5 | 6
}

const EmptyState = ({ icon, title, description, action, titleOrder = 2 }: EmptyStateProps) => (
  <Stack data-testid="empty-state" align="center" gap="sm" ta="center" px="xl" py={48} maw="100%">
    <Box
      aria-hidden
      w={64}
      h={64}
      mb="xs"
      style={{
        borderRadius: '50%',
        background: 'var(--ut-sunken)',
        color: 'var(--ut-muted)',
        display: 'grid',
        placeItems: 'center',
      }}>
      {icon}
    </Box>
    <Title order={titleOrder} size="xl">
      {title}
    </Title>
    <Text c="dimmed" size="md" maw={380}>
      {description}
    </Text>
    {action && <Box mt="sm">{action}</Box>}
  </Stack>
)

export default EmptyState
