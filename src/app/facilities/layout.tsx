import React from 'react'
import type { Metadata } from 'next'
import DemoBanner from '@/components/Common/DemoBanner/DemoBanner'

export const metadata: Metadata = {
  title: 'Regionales',
  robots: { index: false },
}

const FacilitiesLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <DemoBanner />
    {children}
  </>
)

export default FacilitiesLayout
