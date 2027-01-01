'use client'
import React, { useState } from 'react'
import axios from 'axios'
import { MantineProvider, localStorageColorSchemeManager } from '@mantine/core'
import { ModalsProvider } from '@mantine/modals'
import { Notifications } from '@mantine/notifications'
import { QueryClientProvider } from '@tanstack/react-query'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Analytics } from '@vercel/analytics/react'

import { COLOR_SCHEME_STORAGE_KEY, DEFAULT_COLOR_SCHEME } from './colorScheme'
import Theme, { cssVariablesResolver } from './theme'
import Layout from '@/components/Layout/Layout'
import { clientForRender } from '../../utils/query/queryClient'

// The client side of the root layout, which stays a server component so it can export metadata
const Providers = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = useState(clientForRender)

  // Detect the user's theme preference (dark or light)
  const colorSchemeManager = localStorageColorSchemeManager({ key: COLOR_SCHEME_STORAGE_KEY })

  // Global configs
  axios.defaults.withCredentials = true

  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider
        theme={Theme}
        cssVariablesResolver={cssVariablesResolver}
        colorSchemeManager={colorSchemeManager}
        defaultColorScheme={DEFAULT_COLOR_SCHEME}>
        <ModalsProvider>
          <Layout>
            {children}
            <Notifications />
            <SpeedInsights />
            <Analytics />
          </Layout>
        </ModalsProvider>
      </MantineProvider>
    </QueryClientProvider>
  )
}

export default Providers
