'use client'
import React from 'react'
import axios from 'axios'

import {
  ColorSchemeScript,
  MantineProvider,
  localStorageColorSchemeManager,
  mantineHtmlProps,
} from '@mantine/core'
import '@mantine/core/styles.css'
import '@mantine/dates/styles.css'
import '@mantine/notifications/styles.css'
import '@mantine/tiptap/styles.css'
import '@/styles/globals.scss'

import { COLOR_SCHEME_STORAGE_KEY, DEFAULT_COLOR_SCHEME } from './colorScheme'
import Theme, { cssVariablesResolver } from './theme'
import { inter, sourceSerif } from './fonts'
import Layout from '@/components/Layout/Layout'
import HeadIcons from '@/components/Layout/HeadIcons'
import { Notifications } from '@mantine/notifications'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../../utils/query/queryClient'
import { ModalsProvider } from '@mantine/modals'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Analytics } from '@vercel/analytics/react'

const App = ({ children }: { children: React.ReactNode }) => {
  // Detect the user's theme preference (dark or light)
  const colorSchemeManager = localStorageColorSchemeManager({ key: COLOR_SCHEME_STORAGE_KEY })

  // Global configs
  axios.defaults.withCredentials = true

  return (
    // mantineHtmlProps: ColorSchemeScript sets the scheme on <html> before hydration,
    // so the server markup must not be compared against it (Mantine's Next.js setup)
    <html
      lang="es"
      className={`${inter.variable} ${sourceSerif.variable}`}
      {...mantineHtmlProps}
      data-mantine-color-scheme={DEFAULT_COLOR_SCHEME}>
      <head>
        <ColorSchemeScript
          defaultColorScheme={DEFAULT_COLOR_SCHEME}
          localStorageKey={COLOR_SCHEME_STORAGE_KEY}
        />
        <title>Universiteams</title>
        <meta name="description" content="Pro Scientific Dissemination & Volunteering" />
        <HeadIcons />
      </head>
      <body>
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
      </body>
    </html>
  )
}

export default App
