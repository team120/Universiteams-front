'use client'
import React from 'react'
import { Alert } from '@mantine/core'
import { IconInfoCircle } from '@tabler/icons-react'

interface DemoBannerProps {
  // For the pages where only some of the data is a demo
  children?: React.ReactNode
}

// A region, not a note: the project page already has one note, and tests find it by that role
const DemoBanner = ({ children }: DemoBannerProps) => (
  <Alert
    role="region"
    aria-label="Datos de demostración"
    icon={<IconInfoCircle size={20} />}
    mb="md"
    data-testid="demo-banner">
    {children ??
      'Estás viendo datos de demostración: los proyectos y las personas que aparecen son de ejemplo.'}
  </Alert>
)

export default DemoBanner
