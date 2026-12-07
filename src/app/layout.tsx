'use client'
import React from 'react'
import axios from 'axios'

import { ColorSchemeScript, MantineProvider, localStorageColorSchemeManager } from '@mantine/core'
import '@mantine/core/styles.css'
import '@mantine/dates/styles.css'
import '@mantine/notifications/styles.css'
import '@mantine/tiptap/styles.css'
import '@/styles/globals.scss'

import Theme, { cssVariablesResolver } from './theme'
import { inter, sourceSerif } from './fonts'
import Layout from '@/components/Layout/Layout'
import { Notifications } from '@mantine/notifications'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../../utils/query/queryClient'
import { ModalsProvider } from '@mantine/modals'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Analytics } from '@vercel/analytics/react'

const App = ({ children }: { children: React.ReactNode }) => {
  // Detect the user's theme preference (dark or light)
  const colorSchemeManager = localStorageColorSchemeManager({ key: 'mantine-color-scheme' })

  // Global configs
  axios.defaults.withCredentials = true

  return (
    <html lang="es" className={`${inter.variable} ${sourceSerif.variable}`}>
      <head>
        <ColorSchemeScript defaultColorScheme="light" localStorageKey="mantine-color-scheme" />
        <title>Universiteams</title>
        <meta name="description" content="Pro Scientific Dissemination & Volunteering" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <MantineProvider
            theme={Theme}
            cssVariablesResolver={cssVariablesResolver}
            colorSchemeManager={colorSchemeManager}
            defaultColorScheme="light">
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
      </body>
    </html>
  )
}

export default App
