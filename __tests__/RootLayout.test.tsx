import React from 'react'
import App from '../src/app/layout'
import { DEFAULT_COLOR_SCHEME } from '../src/app/colorScheme'
import { inter, sourceSerif } from '../src/app/fonts'

jest.mock('@/components/Layout/Layout', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
// Jest can't resolve these packages' export maps; the layout only needs them to exist
jest.mock('@vercel/speed-insights/next', () => ({ SpeedInsights: () => null }), { virtual: true })
jest.mock('@vercel/analytics/react', () => ({ Analytics: () => null }), { virtual: true })

type HtmlProps = React.HTMLAttributes<HTMLHtmlElement> & {
  'data-mantine-color-scheme'?: string
}

// App has no hooks, so calling it returns the <html> element without mounting a document
const html = () => App({ children: null }) as React.ReactElement<HtmlProps>

describe('Root layout <html>', () => {
  it('is an <html> element in Spanish with the font classes', () => {
    const el = html()
    expect(el.type).toBe('html')
    expect(el.props.lang).toBe('es')
    expect(el.props.className).toContain(inter.variable)
    expect(el.props.className).toContain(sourceSerif.variable)
  })

  it('spreads mantineHtmlProps so ColorSchemeScript does not cause a hydration mismatch', () => {
    const el = html()
    expect(el.props.suppressHydrationWarning).toBe(true)
    expect(el.props['data-mantine-color-scheme']).toBe(DEFAULT_COLOR_SCHEME)
  })
})
