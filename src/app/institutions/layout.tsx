import React from 'react'
import type { Metadata } from 'next'
import DemoBanner from '@/components/Common/DemoBanner/DemoBanner'

export const metadata: Metadata = {
  title: 'Instituciones',
  robots: { index: false },
}

const InstitutionsLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <DemoBanner />
    {children}
  </>
)

export default InstitutionsLayout
