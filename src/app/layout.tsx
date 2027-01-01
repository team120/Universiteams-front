import React from 'react'
import type { Metadata } from 'next'

import { ColorSchemeScript, mantineHtmlProps } from '@mantine/core'
import '@mantine/core/styles.css'
import '@mantine/dates/styles.css'
import '@mantine/notifications/styles.css'
import '@mantine/tiptap/styles.css'
import '@/styles/globals.scss'

import { COLOR_SCHEME_STORAGE_KEY, DEFAULT_COLOR_SCHEME } from './colorScheme'
import { inter, sourceSerif } from './fonts'
import Providers from './providers'
import HeadIcons from '@/components/Layout/HeadIcons'
import Env from '../../utils/config/Env'

// Open Graph has no title or description here: Next.js fills them with each page's own
export const metadata: Metadata = {
  metadataBase: new URL(Env.siteUrl),
  title: { template: '%s · Universiteams', default: 'Universiteams' },
  description:
    'Plataforma de proyectos de investigación universitarios: los equipos publican sus proyectos, y estudiantes y docentes los encuentran y se suman.',
  openGraph: {
    type: 'website',
    siteName: 'Universiteams',
    locale: 'es_AR',
    images: [{ url: '/universiteams_banner.png', width: 600, height: 200, alt: 'Universiteams' }],
  },
}

const App = ({ children }: { children: React.ReactNode }) => (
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
      <HeadIcons />
    </head>
    <body>
      <Providers>{children}</Providers>
    </body>
  </html>
)

export default App
