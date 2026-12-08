import React from 'react'
import { Box, Paper, Stack, Text, Title } from '@mantine/core'
import classes from './StyleGuide.module.css'

// Sections of the design system, in the order of docs/design/design-system.html (workspace repo)
export const SECTION_TITLES = {
  color: 'Color',
  tipografia: 'Tipografía',
  espacio: 'Espacio y esquinas',
  iconos: 'Íconos',
  botones: 'Botones',
  formularios: 'Formularios',
  insignias: 'Insignias y avatares',
  pestanas: 'Pestañas y segmentos',
  paginacion: 'Paginación',
  avisos: 'Avisos y notificaciones',
  dialogos: 'Diálogos',
  estados: 'Estados',
  tabla: 'Tabla',
}

export type SectionId = keyof typeof SECTION_TITLES

interface SectionProps {
  id: SectionId
  lead: string
  children: React.ReactNode
}

export const Section = ({ id, lead, children }: SectionProps) => (
  <Box component="section" id={id} aria-labelledby={`${id}-title`} className={classes.section}>
    <Title order={2} id={`${id}-title`}>
      {SECTION_TITLES[id]}
    </Title>
    <Text c="dimmed" mt="xs" mb="lg" maw={680}>
      {lead}
    </Text>
    <Stack gap="lg">{children}</Stack>
  </Box>
)

interface SpecimenProps {
  caption: string
  children: React.ReactNode
}

// A framed example with a small caption
export const Specimen = ({ caption, children }: SpecimenProps) => (
  <Paper p="lg" data-testid="style-guide-specimen">
    <Text size="xs" fw={600} c="dimmed" tt="uppercase" mb="md">
      {caption}
    </Text>
    {children}
  </Paper>
)
