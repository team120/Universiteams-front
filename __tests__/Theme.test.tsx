import fs from 'fs'
import path from 'path'
import {
  Button,
  MantineProvider,
  MantineTheme,
  mergeMantineTheme,
  DEFAULT_THEME,
} from '@mantine/core'
import Theme, { cssVariablesResolver } from '../src/app/theme'
import { COLOR_SCHEME_STORAGE_KEY, DEFAULT_COLOR_SCHEME } from '../src/app/colorScheme'
import { darkTokens, lightTokens } from '../src/app/tokens'

const resolved = (): { light: Record<string, string>; dark: Record<string, string> } => {
  const theme = mergeMantineTheme(DEFAULT_THEME, Theme) as MantineTheme
  const r = cssVariablesResolver(theme)
  return { light: r.light as Record<string, string>, dark: r.dark as Record<string, string> }
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const read = (file: string) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')

describe('Theme foundations', () => {
  it('AC1: the app is light by default', () => {
    expect(DEFAULT_COLOR_SCHEME).toBe('light')
    expect(read('src/app/layout.tsx')).toContain('defaultColorScheme={DEFAULT_COLOR_SCHEME}')
    const { light } = resolved()
    expect(light['--ut-paper']).toBe('#F7F4EE')
    expect(light['--ut-ink']).toBe('#1D1A16')
    expect(light['--mantine-color-body']).toBe('var(--ut-paper)')
    expect(light['--mantine-color-text']).toBe('var(--ut-ink)')
  })

  it('AC2: dark mode uses the dark paper and ink, and the choice is saved under the same key', () => {
    const { dark } = resolved()
    expect(dark['--ut-paper']).toBe('#16130F')
    expect(dark['--ut-ink']).toBe('#EEE8DD')
    expect(dark['--mantine-color-body']).toBe('var(--ut-paper)')
    expect(COLOR_SCHEME_STORAGE_KEY).toBe('mantine-color-scheme')
    const layout = read('src/app/layout.tsx')
    const providers = read('src/app/providers.tsx')
    expect(providers).toContain('key: COLOR_SCHEME_STORAGE_KEY')
    expect(layout).toContain('localStorageKey={COLOR_SCHEME_STORAGE_KEY}')
    expect(layout + providers).not.toContain("'mantine-color-scheme'")
  })

  it('AC3: the primary color is the ink scale, shade 7 in light and 6 in dark', () => {
    expect(Theme.primaryColor).toBe('ink')
    expect(Theme.primaryShade).toEqual({ light: 7, dark: 6 })
    expect(Theme.colors?.ink).toEqual([
      '#EEF2F8',
      '#DEE5F1',
      '#BCCAE2',
      '#97ABD0',
      '#728CBD',
      '#4F6DA6',
      '#33528A',
      '#1F3A68',
      '#182E53',
      '#11213D',
    ])
    const { light, dark } = resolved()
    expect(light['--mantine-color-ink-filled']).toBe('var(--mantine-color-ink-7)')
    expect(dark['--mantine-color-ink-filled']).toBe('var(--mantine-color-ink-6)')
  })

  it('AC3: a default filled button resolves to the ink filled color with white text', () => {
    const theme = mergeMantineTheme(DEFAULT_THEME, Theme) as MantineTheme
    const colors = theme.variantColorResolver({
      color: theme.primaryColor,
      theme,
      variant: 'filled',
    })
    expect(colors.background).toBe('var(--mantine-color-ink-filled)')
    expect(colors.hover).toBe('var(--mantine-color-ink-filled-hover)')
    expect(colors.color).toBe('var(--mantine-color-white)')
    // shade 7 (#1F3A68) in light, shade 6 (#33528A) in dark
    expect(theme.colors.ink[7]).toBe('#1F3A68')
    expect(theme.colors.ink[6]).toBe('#33528A')
  })

  it('AC4: every semantic token is a --ut-<name> variable in both modes', () => {
    const { light, dark } = resolved()
    const names = Object.keys(lightTokens)
    expect(names).toHaveLength(24)
    expect(Object.keys(darkTokens)).toEqual(names)
    for (const name of names) {
      expect(light[`--ut-${name}`]).toBe((lightTokens as Record<string, string>)[name])
      expect(dark[`--ut-${name}`]).toBe((darkTokens as Record<string, string>)[name])
    }
    expect(light['--mantine-color-default-border']).toBe('var(--ut-line-2)')
  })

  it('AC5: fonts are Inter and Source Serif 4 at 600, self-hosted', () => {
    expect(Theme.fontFamily).toContain('--font-inter')
    expect(Theme.headings?.fontFamily).toContain('--font-source-serif')
    expect(Theme.headings?.fontWeight).toBe('600')
    const sources = [
      read('src/app/theme.ts'),
      read('src/app/fonts.ts'),
      read('src/app/layout.tsx'),
    ].join()
    expect(sources).toContain("from 'next/font/google'")
    expect(sources).not.toMatch(/Greycliff|Verdana|fonts\.googleapis\.com/)
  })

  it('AC6: sizes, spacing and radius follow the design scale', () => {
    expect(Theme.fontSizes).toEqual({
      xs: '13px',
      sm: '14px',
      md: '15px',
      lg: '16.5px',
      xl: '20px',
    })
    expect(Theme.spacing).toEqual({ xs: '4px', sm: '8px', md: '12px', lg: '16px', xl: '24px' })
    expect(Theme.radius).toEqual({ xs: '2px', sm: '4px', md: '6px', lg: '8px', xl: '12px' })
    expect(Theme.defaultRadius).toBe('md')
  })

  describe('AC7: text tokens have at least 4.5:1 contrast on paper and surface', () => {
    const textTokens = [
      'ink',
      'ink-2',
      'muted',
      'accent-text',
      'success',
      'warning',
      'danger',
    ] as const
    const modes = [
      ['light', lightTokens],
      ['dark', darkTokens],
    ] as const
    for (const [mode, tokens] of modes) {
      for (const bg of ['paper', 'surface'] as const) {
        it.each(textTokens)(`${mode}: %s on ${bg}`, (token) => {
          expect(contrast(tokens[token], tokens[bg])).toBeGreaterThanOrEqual(4.5)
        })
      }
    }
  })
})
