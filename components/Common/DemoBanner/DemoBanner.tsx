'use client'
import React from 'react'
import { Alert } from '@mantine/core'
import { IconInfoCircle } from '@tabler/icons-react'

// A region, not a note: the project page already has one note, and tests find it by that role
const DemoBanner = () => (
  <Alert
    role="region"
    aria-label="Datos de demostración"
    icon={<IconInfoCircle size={20} />}
    mb="md"
    data-testid="demo-banner">
    Estás viendo datos de demostración: los proyectos y las personas que aparecen son de ejemplo.
  </Alert>
)

export default DemoBanner
