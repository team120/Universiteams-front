import React from 'react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Cuenta',
  robots: { index: false },
}

const AccountLayout = ({ children }: { children: React.ReactNode }) => <>{children}</>

export default AccountLayout
