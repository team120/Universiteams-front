import { createTheme } from '@mantine/core'

// Mantine theme
const Theme = createTheme({
  primaryColor: 'blue',
  // Mantine 9 defaults to 'md'; the redesign is a separate epic, so keep today's look
  defaultRadius: 'sm',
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
