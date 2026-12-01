import {
  createTheme,
  defaultVariantColorsResolver,
  parseThemeColor,
  rgba,
  VariantColorsResolver,
} from '@mantine/core'

// Mantine 9 paints the light variant of a shaded color (color="pink.6") as a solid fill, which hides
// the text. Keep the Mantine 7 look: a 10% tint of the shade, in the shade's color.
const variantColorResolver: VariantColorsResolver = (input) => {
  const parsed = parseThemeColor({
    color: input.color || input.theme.primaryColor,
    theme: input.theme,
  })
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
  primaryColor: 'blue',
  // Mantine 9 defaults to 'md'; the redesign is a separate epic, so keep today's look
  defaultRadius: 'sm',
  variantColorResolver,
  // Mantine 9 raised 'medium' (input labels) from 500 to 600
  fontWeights: { regular: '400', medium: '500', bold: '700' },
  // Mantine 8 shows a dot in the Switch thumb by default
  components: { Switch: { defaultProps: { withThumbIndicator: false } } },
  shadows: {
    md: '1px 1px 3px rgba(0, 0, 0, .25)',
    xl: '5px 5px 3px rgba(0, 0, 0, .25)',
  },
  fontFamily: 'Verdana, sans-serif',
  fontFamilyMonospace: 'Monaco, Courier, monospace',
  headings: { fontFamily: 'Greycliff CF, sans-serif' },
  breakpoints: { xs: '36em', sm: '576px', md: '768px', lg: '992px', xl: '1200px' },
})

export default Theme
