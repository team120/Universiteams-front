import Theme from 'src/app/theme'

// Phone widths: below the sm breakpoint. Exclusive, like Mantine's hiddenFrom="sm" (min-width: sm)
// hides the menu button from sm up, so at exactly sm there is the sidebar, and no gap
export const phoneQuery = `(max-width: ${parseFloat(Theme.breakpoints?.sm ?? '576px') - 0.1}px)`
