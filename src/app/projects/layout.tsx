import React from 'react'
import type { Metadata } from 'next'
import DemoBanner from '@/components/Common/DemoBanner/DemoBanner'

export const metadata: Metadata = {
  title: 'Proyectos',
  robots: { index: false },
}

const ProjectsLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <DemoBanner />
    {children}
  </>
)

export default ProjectsLayout
