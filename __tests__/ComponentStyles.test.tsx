import '@testing-library/jest-dom/extend-expect'
import fs from 'fs'
import path from 'path'
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  ActionIcon,
  Badge,
  Card,
  Button,
  DEFAULT_THEME,
  MantineProvider,
  MantineTheme,
  TextInput,
  mergeMantineTheme,
} from '@mantine/core'
import Theme, { cssVariablesResolver } from '../src/app/theme'
import { density } from '../src/app/tokens'
import { CONTROL_HEIGHTS, themeComponents } from '../src/app/themeComponents'
import EmptyState from '../components/Common/EmptyState/EmptyState'
import ErrorState from '../components/Common/ErrorState/ErrorState'

const theme = mergeMantineTheme(DEFAULT_THEME, Theme) as MantineTheme
const read = (file: string) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
const scss = read('styles/components/_mantine.scss')

const renderThemed = (ui: React.ReactElement) =>
  render(
    <MantineProvider theme={Theme} cssVariablesResolver={cssVariablesResolver}>
      {ui}
    </MantineProvider>
  )

const varsOf = (name: keyof typeof themeComponents, part: string) => {
  const vars = (
    themeComponents[name] as unknown as { vars: (t: unknown, p: unknown) => unknown }
  ).vars(theme, {}) as Record<string, Record<string, string>>
  return vars[part]
}

describe('Cómoda density', () => {
  it('AC3/AC4: tokens for card padding, main padding, gap and navigation item padding', () => {
    expect(density).toEqual({
      cardPadding: '20px 22px',
      mainPadding: '28px 36px',
      gap: '12px',
      navItemPaddingY: '7px',
    })
    const { variables } = cssVariablesResolver(theme)
    expect(variables).toMatchObject({
      '--ut-card-padding': '20px 22px',
      '--ut-main-padding': '28px 36px',
      '--ut-gap': '12px',
      '--ut-nav-item-py': '7px',
    })
  })

  it('AC3: a Card without a padding prop gets 22 px sideways and 20 px up and down', () => {
    renderThemed(<Card data-testid="plain">x</Card>)
    const style = screen.getByTestId('plain').getAttribute('style')
    expect(style).toContain('--card-padding: 22px')
    expect(style).toContain('--ut-card-pad-y: 20px')
    expect(style).not.toMatch(/(^|;\s*)padding:/)
  })

  it('AC3: an explicit Card padding prop is kept, and Card.Section follows it', () => {
    renderThemed(
      <Card padding="xl" data-testid="explicit">
        <Card.Section>s</Card.Section>
      </Card>
    )
    const style = screen.getByTestId('explicit').getAttribute('style')
    expect(style).toContain('--card-padding: var(--mantine-spacing-xl)')
    expect(style).not.toContain('--ut-card-pad-y')
    expect(style).not.toMatch(/(^|;\s*)padding:/)
  })

  it('AC3: Paper uses the card padding from the stylesheet', () => {
    expect(scss).toMatch(/\.mantine-Paper-root \{\s*padding: var\(--ut-card-padding\)/)
  })

  it('AC3: the main padding is added to the AppShell offsets, not instead of them', () => {
    const block = /\.mantine-AppShell-main\.mantine-AppShell-main \{([^}]*)\}/.exec(scss)?.[1] ?? ''
    expect(block).toContain(
      'padding-inline-start: calc(var(--app-shell-navbar-offset, 0rem) + var(--ut-main-padding-x))'
    )
    expect(block).toContain(
      'padding-top: calc(var(--app-shell-header-offset, 0rem) + var(--ut-main-padding-y))'
    )
    expect(block).not.toMatch(/^\s*padding:/m)
    const { variables } = cssVariablesResolver(theme)
    expect(variables).toMatchObject({
      '--ut-main-padding-x': '36px',
      '--ut-main-padding-y': '28px',
    })
  })
})

describe('Component styles', () => {
  it('AC1: Cómoda sizes: 36 px by default, 30 px for xs and 42 px for lg, 14 px text, radius md', () => {
    expect(CONTROL_HEIGHTS.sm[0]).toBe('30px')
    expect(CONTROL_HEIGHTS.sm[1]).toBe('36px')
    expect(CONTROL_HEIGHTS.sm[3]).toBe('42px')
    expect(CONTROL_HEIGHTS.md[0]).toBe('30px')
    expect(CONTROL_HEIGHTS.md[2]).toBe('36px')
    expect(CONTROL_HEIGHTS.md[3]).toBe('42px')
    // Button, Input (TextInput, Textarea, Select, MultiSelect, PasswordInput, DateInput): default size sm
    expect(varsOf('Button', 'root')).toMatchObject({
      '--button-height-xs': '30px',
      '--button-height-sm': '36px',
      '--button-height-lg': '42px',
    })
    expect(varsOf('Input', 'wrapper')).toMatchObject({
      '--input-height-xs': '30px',
      '--input-height-sm': '36px',
      '--input-height-lg': '42px',
    })
    // ActionIcon and Pagination: default size md
    expect(varsOf('ActionIcon', 'root')).toMatchObject({
      '--ai-size-xs': '30px',
      '--ai-size-md': '36px',
      '--ai-size-lg': '42px',
    })
    expect(varsOf('Pagination', 'root')).toMatchObject({
      '--pagination-control-size-xs': '30px',
      '--pagination-control-size-md': '36px',
      '--pagination-control-size-lg': '42px',
    })
    expect(scss).toContain('.mantine-SegmentedControl-root')
    // border 1 + root padding 2 + label 20 + padding-y: 30 / 36 / 42 px
    const rootPadding = Number(
      /\.mantine-SegmentedControl-root \{\s*padding: (\d+)px/.exec(scss)?.[1]
    )
    const labelLine = Number(
      /\.mantine-SegmentedControl-label \{\s*line-height: (\d+)px/.exec(scss)?.[1]
    )
    const heightOf = (size: string) => {
      const y = Number(new RegExp(`--sc-padding-${size}: (\\d+)(?:px)? `).exec(scss)?.[1])
      return 2 + rootPadding * 2 + labelLine + y * 2
    }
    expect([heightOf('xs'), heightOf('sm'), heightOf('lg')]).toEqual([30, 36, 42])
    expect(theme.fontSizes.sm).toBe('14px')
    expect(theme.radius.md).toBe('6px')
    expect(theme.defaultRadius).toBe('md')
  })

  it('AC1: a rendered button and input carry the Cómoda height variables', () => {
    renderThemed(
      <>
        <Button>Guardar</Button>
        <TextInput label="Nombre" />
        <ActionIcon aria-label="Cerrar" />
      </>
    )
    expect(screen.getByRole('button', { name: 'Guardar' }).getAttribute('style')).toContain(
      '--button-height-sm: 36px'
    )
    expect(
      screen.getByRole('textbox', { name: 'Nombre' }).parentElement?.getAttribute('style')
    ).toContain('--input-height-sm: 36px')
    expect(screen.getByRole('button', { name: 'Cerrar' }).getAttribute('style')).toContain(
      '--ai-size-md: 36px'
    )
  })

  it('AC2: button variants use the design tokens and the focus ring', () => {
    const resolve = (variant: string, color?: string) =>
      theme.variantColorResolver({ theme, variant, color: color ?? theme.primaryColor })
    expect(resolve('subtle')).toMatchObject({
      color: 'var(--ut-accent-text)',
      hover: 'var(--ut-accent-soft)',
    })
    expect(resolve('filled', 'red')).toMatchObject({
      background: 'var(--ut-danger)',
      hover: 'var(--ut-danger-hover)',
      color: 'var(--ut-on-danger)',
    })
    const vars = cssVariablesResolver(theme)
    expect((vars.light as Record<string, string>)['--ut-on-danger']).toBe('#FFFFFF')
    expect((vars.dark as Record<string, string>)['--ut-on-danger']).toBe('#1D1A16')
    expect(theme.colors.ink[7]).toBe('#1F3A68')
    expect((vars.light as Record<string, string>)['--mantine-color-default-border']).toBe(
      'var(--ut-line-2)'
    )
    expect(scss).toMatch(/\.mantine-Button-root[\s\S]*&:focus-visible[\s\S]*var\(--ut-focus\)/)
    expect(scss).toContain('.mantine-Input-input:focus')
  })

  it('AC3: field label, description and error follow the design', () => {
    const styles = themeComponents.InputWrapper.styles as unknown as Record<
      string,
      Record<string, unknown>
    >
    expect(styles.label).toMatchObject({ fontSize: 'var(--mantine-font-size-sm)', fontWeight: 600 })
    expect(styles.description).toMatchObject({
      fontSize: 'var(--mantine-font-size-xs)',
      color: 'var(--ut-muted)',
    })
    expect(styles.error).toMatchObject({
      fontSize: 'var(--mantine-font-size-xs)',
      color: 'var(--ut-danger)',
    })
    expect(scss).toContain('.mantine-InputWrapper-error')
    expect(scss).toContain('&::before')
    expect(scss).toContain('border-color: var(--ut-danger)')
    const vars = cssVariablesResolver(theme)
    expect((vars.light as Record<string, string>)['--mantine-color-error']).toBe('var(--ut-danger)')
  })

  it('AC3: a field with an error renders it next to the input', () => {
    renderThemed(<TextInput label="Correo" description="Tu correo" error="Correo inválido" />)
    expect(screen.getByText('Correo inválido')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Correo' })).toBeInvalid()
  })

  it('AC4: badges, tabs, avatars, tables, menus, modals and notifications follow the design', () => {
    const c = themeComponents as unknown as Record<
      string,
      { styles?: Record<string, Record<string, unknown>>; defaultProps?: Record<string, unknown> }
    >
    expect(c.Badge.defaultProps).toMatchObject({ variant: 'outline' })
    expect(c.Badge.styles?.root).toMatchObject({ textTransform: 'uppercase' })
    expect(scss).toContain('border-bottom: 2px solid var(--ut-accent)')
    expect(c.Avatar.styles?.placeholder).toMatchObject({
      backgroundColor: 'var(--ut-accent-soft)',
      color: 'var(--ut-accent-soft-ink)',
    })
    expect(c.Table.styles?.th).toMatchObject({ backgroundColor: 'var(--ut-sunken)' })
    expect(c.Menu.styles?.dropdown).toMatchObject({ boxShadow: 'var(--ut-shadow-pop)' })
    expect(c.Modal.styles?.content).toMatchObject({ boxShadow: 'var(--ut-shadow-pop)' })
    expect(c.Modal.defaultProps).toMatchObject({ radius: 'xl' })
    expect(scss).toMatch(/\.mantine-Modal-overlay \{\s*background-color: var\(--ut-overlay\)/)
    expect(scss).toContain(':not(:checked):not([data-indeterminate])')
    expect(c.Tabs.styles?.tab).not.toHaveProperty('color')
    expect(c.Checkbox.styles).toBeUndefined()
    expect(c.Notification.styles?.root).toMatchObject({ boxShadow: 'var(--ut-shadow-pop)' })
    expect(c.Checkbox.defaultProps).toMatchObject({ radius: 'sm' })
    expect(scss).toContain('.mantine-Skeleton-root')
  })

  it('AC4: a Badge with no props renders muted with a line-2 border', () => {
    renderThemed(<Badge>Formal</Badge>)
    const style =
      screen.getByText('Formal').closest('.mantine-Badge-root')?.getAttribute('style') ?? ''
    expect(style).toContain('--badge-color: var(--ut-muted)')
    expect(style).toContain('--badge-bd: 1px solid var(--ut-line-2)')
  })

  it('AC4: the badge text size applies only to the default size', () => {
    renderThemed(
      <>
        <Badge>Chico</Badge>
        <Badge size="lg">Grande</Badge>
      </>
    )
    const styleOf = (t: string) =>
      screen.getByText(t).closest('.mantine-Badge-root')?.getAttribute('style') ?? ''
    expect(styleOf('Chico')).toContain('--badge-fz: 11.5px')
    expect(styleOf('Grande')).not.toContain('--badge-fz: 11.5px')
  })

  it('AC2: the Switch focus ring is drawn on its track', () => {
    expect(scss).toContain('.mantine-Switch-input:focus-visible + .mantine-Switch-track')
  })

  it('AC5: Paper and Card are a surface with a 1 px line border, radius lg and no shadow', () => {
    const c = themeComponents as unknown as Record<
      string,
      { styles: { root: Record<string, unknown> }; defaultProps: Record<string, unknown> }
    >
    for (const name of ['Paper', 'Card']) {
      expect(c[name].defaultProps).toMatchObject({ radius: 'lg', withBorder: true })
      expect(c[name].defaultProps.shadow).toBeUndefined()
      expect(c[name].styles.root).toMatchObject({
        backgroundColor: 'var(--ut-surface)',
        borderColor: 'var(--ut-line)',
      })
    }
  })

  it('AC6: EmptyState renders the icon, an h2 title, the description and the action', () => {
    renderThemed(
      <EmptyState
        icon={<svg data-testid="icon" />}
        title="Sin resultados"
        description="Probá con otros filtros"
        action={<Button>Limpiar filtros</Button>}
      />
    )
    expect(screen.getByTestId('empty-state')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Sin resultados' })).toBeInTheDocument()
    expect(screen.getByText('Probá con otros filtros')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Limpiar filtros' })).toBeInTheDocument()
    expect(screen.getByTestId('icon')).toBeInTheDocument()
  })

  it('AC6: EmptyState takes a heading level and an optional action', () => {
    renderThemed(<EmptyState icon={null} title="Vacío" description="Nada" titleOrder={3} />)
    expect(screen.getByRole('heading', { level: 3, name: 'Vacío' })).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('AC7: ErrorState shows the default title and calls onRetry from "Reintentar"', async () => {
    const onRetry = jest.fn()
    renderThemed(<ErrorState description="No pudimos cargar los proyectos" onRetry={onRetry} />)
    expect(screen.getByTestId('error-state')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Algo salió mal' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('AC7: ErrorState accepts a custom title', () => {
    renderThemed(<ErrorState title="Falló" description="x" onRetry={jest.fn()} />)
    expect(screen.getByRole('heading', { name: 'Falló' })).toBeInTheDocument()
  })

  it('AC8: both states wrap inside the viewport with no fixed width', () => {
    renderThemed(
      <>
        <EmptyState icon={null} title="Vacío" description="Nada" />
        <ErrorState description="Error" onRetry={jest.fn()} />
      </>
    )
    for (const id of ['empty-state', 'error-state']) {
      const style = screen.getByTestId(id).getAttribute('style') ?? ''
      expect(style).not.toMatch(/(^|;)\s*width:/)
      expect(style).toContain('max-width: 100%')
    }
  })
})
