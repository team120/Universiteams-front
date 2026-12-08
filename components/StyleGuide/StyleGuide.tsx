'use client'
import React from 'react'
import {
  Anchor,
  Box,
  Group,
  SegmentedControl,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core'
import { SECTION_TITLES, SectionId } from './Section'
import FoundationSections from './FoundationSections'
import ComponentSections from './ComponentSections'
import FeedbackSections from './FeedbackSections'
import classes from './StyleGuide.module.css'

// Every token and component of the design system, rendered with the real theme.
// Development only: src/app/dev/style-guide/page.dev.tsx is a page only in `next dev`
// (pageExtensions in next.config.js), so production builds answer 404.
const StyleGuide = () => {
  const { setColorScheme } = useMantineColorScheme()
  const colorScheme = useComputedColorScheme('light')

  return (
    <Box px={{ base: 'md', sm: 'xl' }} py="xl">
      <Group justify="space-between" align="flex-start" gap="md" mb="xl">
        <Stack gap="xs">
          <Title order={1}>Sistema de diseño</Title>
          <Text c="dimmed" maw={640}>
            Los tokens y componentes del tema, con los componentes reales. Para construir pantallas
            nuevas y revisar que un cambio no rompa el estilo. Solo en desarrollo.
          </Text>
        </Stack>
        <SegmentedControl
          aria-label="Modo"
          value={colorScheme}
          onChange={(value) => setColorScheme(value === 'dark' ? 'dark' : 'light')}
          data={[
            { label: 'Claro', value: 'light' },
            { label: 'Oscuro', value: 'dark' },
          ]}
        />
      </Group>
      <div className={classes.layout}>
        <Box component="nav" aria-label="Índice" className={classes.index}>
          <div className={classes.indexList}>
            {(Object.keys(SECTION_TITLES) as SectionId[]).map((id) => (
              <Anchor key={id} href={`#${id}`} size="sm" data-testid="style-guide-index-link">
                {SECTION_TITLES[id]}
              </Anchor>
            ))}
          </div>
        </Box>
        <Stack gap={56} data-testid="style-guide-content">
          <FoundationSections />
          <ComponentSections />
          <FeedbackSections />
        </Stack>
      </div>
    </Box>
  )
}

export default StyleGuide
