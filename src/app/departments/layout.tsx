import React from 'react'
import type { Metadata } from 'next'
import DemoBanner from '@/components/Common/DemoBanner/DemoBanner'

export const metadata: Metadata = {
  title: 'Departamentos',
  robots: { index: false },
}

const DepartmentsLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <DemoBanner />
    {children}
  </>
)

export default DepartmentsLayout
