import React from 'react'
import { IconAlertTriangle } from '@tabler/icons-react'
import { Box, Button, Stack, Text, Title } from '@mantine/core'

interface ErrorStateProps {
  title?: string
  description: string
  // Without it there's nothing to retry (the cause is the input) and the button is left out
  onRetry?: () => void
  // Heading level of the title, h2 by default
  titleOrder?: 1 | 2 | 3 | 4 | 5 | 6
}

const ErrorState = ({
  title = 'Algo salió mal',
  description,
  onRetry,
  titleOrder = 2,
}: ErrorStateProps) => (
  <Stack data-testid="error-state" align="center" gap="sm" ta="center" px="xl" py={48} maw="100%">
    <Box
      aria-hidden
      w={64}
      h={64}
      mb="xs"
      style={{
        borderRadius: '50%',
        background: 'var(--ut-danger-soft)',
        color: 'var(--ut-danger)',
        display: 'grid',
        placeItems: 'center',
      }}>
      <IconAlertTriangle size={28} stroke={1.5} />
    </Box>
    <Title order={titleOrder} size="xl">
      {title}
    </Title>
    <Text c="dimmed" size="md" maw={380}>
      {description}
    </Text>
    {onRetry && (
      <Button variant="default" mt="sm" onClick={onRetry}>
        Reintentar
      </Button>
    )}
  </Stack>
)

export default ErrorState
