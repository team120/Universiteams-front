import '@testing-library/jest-dom/extend-expect'
import React from 'react'
import { act, render, screen } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'

import RelativeTime from '@/components/Post/RelativeTime'

const NOW = new Date('2026-12-02T15:00:00.000Z')

const renderTime = (date: string) =>
  render(
    <MantineProvider>
      <RelativeTime date={date} data-testid="time" />
    </MantineProvider>
  )

describe('RelativeTime', () => {
  beforeEach(() => {
    // Jest 27 runs the legacy fake timers by default, which can't fake Date; its
    // types (from a newer @types/jest) don't list the 'modern' argument
    jest.useFakeTimers('modern' as never)
    jest.setSystemTime(NOW)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should refresh the text every minute', () => {
    renderTime(NOW.toISOString())
    expect(screen.getByTestId('time')).toHaveTextContent('ahora')

    act(() => {
      jest.advanceTimersByTime(60_000)
    })

    expect(screen.getByTestId('time')).toHaveTextContent('1 min')
  })

  it('should stop the refresh interval on unmount', () => {
    const { unmount } = renderTime(NOW.toISOString())
    expect(jest.getTimerCount()).toBeGreaterThan(0)

    unmount()

    expect(jest.getTimerCount()).toBe(0)
  })
})
