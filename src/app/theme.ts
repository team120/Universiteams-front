import {
  createTheme,
  defaultVariantColorsResolver,
  parseThemeColor,
  rgba,
  v8CssVariablesResolver,
  VariantColorsResolver,
  CSSVariablesResolver,
  MantineColorsTuple,
} from '@mantine/core'
import { darkVariables, densityVariables, lightVariables } from './tokens'
import { themeComponents } from './themeComponents'

const ink: MantineColorsTuple = [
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
]

// Kept from the Mantine 9 upgrade: the v8 variables keep the light/outline variants as before.
// On top of it: the design tokens (--ut-*) and Mantine's body, text and border colors mapped to them.
export const cssVariablesResolver: CSSVariablesResolver = (theme) => {
  const v8 = v8CssVariablesResolver(theme)
  return {
    variables: { ...v8.variables, ...densityVariables },
    light: {
      ...v8.light,
      ...lightVariables,
      '--mantine-color-body': 'var(--ut-paper)',
      '--mantine-color-text': 'var(--ut-ink)',
      '--mantine-color-dimmed': 'var(--ut-muted)',
      '--mantine-color-default-border': 'var(--ut-line-2)',
      '--mantine-color-default': 'var(--ut-surface)',
      '--mantine-color-default-hover': 'var(--ut-sunken)',
      '--mantine-color-default-color': 'var(--ut-ink)',
      '--mantine-color-placeholder': 'var(--ut-faint)',
      '--mantine-color-anchor': 'var(--ut-accent-text)',
      '--mantine-color-error': 'var(--ut-danger)',
      '--ut-on-danger': '#FFFFFF',
      '--ut-focus': '0 0 0 3px rgba(31, 58, 104, 0.35)',
    },
    dark: {
      ...v8.dark,
      ...darkVariables,
      '--mantine-color-body': 'var(--ut-paper)',
      '--mantine-color-text': 'var(--ut-ink)',
      '--mantine-color-dimmed': 'var(--ut-muted)',
      '--mantine-color-default-border': 'var(--ut-line-2)',
      '--mantine-color-default': 'var(--ut-surface)',
      '--mantine-color-default-hover': 'var(--ut-sunken)',
      '--mantine-color-default-color': 'var(--ut-ink)',
      '--mantine-color-placeholder': 'var(--ut-faint)',
      '--mantine-color-anchor': 'var(--ut-accent-text)',
      '--mantine-color-error': 'var(--ut-danger)',
      '--ut-on-danger': '#1D1A16',
      '--ut-focus': '0 0 0 3px rgba(157, 182, 227, 0.45)',
    },
  }
}

// Variant colors:
// - filled red: the danger token; subtle on the primary color: accent-text on accent-soft;
//   outline gray (the default Badge): muted text and a line-2 border.
// - light on a shaded color (color="pink.6"): Mantine 9 paints it as a solid fill, which hides the
//   text. Keep the Mantine 7 look: a 10% tint of the shade, in the shade's color.
const variantColorResolver: VariantColorsResolver = (input) => {
  const parsed = parseThemeColor({
    color: input.color || input.theme.primaryColor,
    theme: input.theme,
  })
  const isPrimary = !input.color || input.color === input.theme.primaryColor
  if (input.variant === 'filled' && input.color === 'red') {
    return {
      ...defaultVariantColorsResolver(input),
      background: 'var(--ut-danger)',
      hover: 'var(--ut-danger-hover)',
      color: 'var(--ut-on-danger)',
    }
  }
  if (input.variant === 'subtle' && isPrimary) {
    return {
      ...defaultVariantColorsResolver(input),
      color: 'var(--ut-accent-text)',
      hover: 'var(--ut-accent-soft)',
    }
  }
  if (input.variant === 'outline' && input.color === 'gray') {
    return {
      ...defaultVariantColorsResolver(input),
      color: 'var(--ut-muted)',
      border: '1px solid var(--ut-line-2)',
    }
  }
  if (input.variant === 'light' && parsed.isThemeColor && parsed.shade !== undefined) {
    const shade = input.theme.colors[parsed.color][parsed.shade]
    return {
      ...defaultVariantColorsResolver(input),
      background: rgba(shade, 0.1),
      hover: rgba(shade, 0.12),
      color: `var(--mantine-color-${parsed.color}-${Math.min(parsed.shade, 6)})`,
    }
  }
  return defaultVariantColorsResolver(input)
}

// Mantine theme
const Theme = createTheme({
  colors: { ink },
  primaryColor: 'ink',
  primaryShade: { light: 7, dark: 6 },
  defaultRadius: 'md',
  fontSizes: { xs: '13px', sm: '14px', md: '15px', lg: '16.5px', xl: '20px' },
  spacing: { xs: '4px', sm: '8px', md: '12px', lg: '16px', xl: '24px' },
  radius: { xs: '2px', sm: '4px', md: '6px', lg: '8px', xl: '12px' },
  variantColorResolver,
  // Mantine 9 raised 'medium' (input labels) from 500 to 600
  fontWeights: { regular: '400', medium: '500', bold: '700' },
  components: themeComponents,
  shadows: {
    md: '1px 1px 3px rgba(0, 0, 0, .25)',
    xl: '5px 5px 3px rgba(0, 0, 0, .25)',
  },
  fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif',
  fontFamilyMonospace: 'Monaco, Courier, monospace',
  headings: {
    fontFamily: 'var(--font-source-serif), "Source Serif 4", Georgia, serif',
    fontWeight: '600',
  },
  breakpoints: { xs: '36em', sm: '576px', md: '768px', lg: '992px', xl: '1200px' },
})

export default Theme
