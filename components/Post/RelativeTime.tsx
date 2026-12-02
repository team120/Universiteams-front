'use client'

import React, { useEffect, useState } from 'react'
import { Text, TextProps } from '@mantine/core'

import Dates from 'utils/string/Dates'

const REFRESH_MS = 60_000

type RelativeTimeProps = TextProps & {
  date: string
  'data-testid'?: string
}

// A moment like X shows it ("5 min"), with the full date and time on hover. The text
// refreshes every minute so "ahora" doesn't stay "ahora"
const RelativeTime = ({ date, ...textProps }: RelativeTimeProps) => {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), REFRESH_MS)
    return () => clearInterval(timer)
  }, [])

  const full = Dates.formatTimestampInWords(date)
  return (
    <Text
      component="time"
      dateTime={new Date(date).toISOString()}
      title={full}
      aria-label={full}
      {...textProps}>
      {Dates.formatRelativeTimestamp(date, now)}
    </Text>
  )
}

export default RelativeTime
