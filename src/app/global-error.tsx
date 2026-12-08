'use client'
import React from 'react'
import ErrorGeneric from '@/components/Common/Error/ErrorGeneric'
import HeadIcons from '@/components/Layout/HeadIcons'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

const GlobalError = (props: ErrorProps) => {
  return (
    <html>
      <head>
        <title>Universiteams</title>
        <meta name="description" content="Pro Scientific Dissemination & Volunteering" />
        <HeadIcons />
      </head>
      <body>
        <ErrorGeneric error={props.error} reset={props.reset} />
      </body>
    </html>
  )
}

export default GlobalError
