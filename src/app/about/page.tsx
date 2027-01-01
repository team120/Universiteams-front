import React from 'react'
import type { Metadata } from 'next'
import About from '@/components/About/About'

export const metadata: Metadata = {
  title: 'Sobre nosotros',
  description:
    'Qué es Universiteams, quiénes lo hacemos y los términos y condiciones de uso de la plataforma.',
  alternates: { canonical: '/about' },
}

const AboutPage = () => {
  return <About />
}

export default AboutPage
