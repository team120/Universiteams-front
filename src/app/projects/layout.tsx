import React from 'react'
import type { Metadata } from 'next'

// Each page with real data allows its own indexing. The others show demo data or are the user's
export const metadata: Metadata = {
  // With the template again: a layout's own title takes the root's away from the pages under it
  title: { default: 'Proyectos', template: '%s · Universiteams' },
  robots: { index: false },
}

const ProjectsLayout = ({ children }: { children: React.ReactNode }) => children

export default ProjectsLayout
