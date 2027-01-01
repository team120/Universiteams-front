import React from 'react'
import type { Metadata } from 'next'
import Help from '@/components/Help/Help'

export const metadata: Metadata = {
  title: 'Ayuda',
  description:
    'Manuales de usuario de Universiteams y cómo contactar al equipo o informar un error.',
  alternates: { canonical: '/help' },
}

const HelpPage = () => {
  return <Help />
}

export default HelpPage
