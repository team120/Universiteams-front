// Semantic color tokens of the design system (docs/design/design-system.html in the workspace repo).
// Each one is exposed as the CSS variable --ut-<name>, with a value per color scheme.
export type ColorTokens = Record<string, string>

export const lightTokens = {
  paper: '#F7F4EE',
  surface: '#FFFFFF',
  sunken: '#F1EDE5',
  ink: '#1D1A16',
  'ink-2': '#3A352E',
  muted: '#756D61',
  faint: '#A39A8C',
  line: '#E6E0D5',
  'line-2': '#D6CEC0',
  accent: '#1F3A68',
  'accent-hover': '#182E53',
  'accent-text': '#1F3A68',
  'accent-soft': '#DEE5F1',
  'accent-soft-ink': '#1A3159',
  'accent-line': '#AFBEDA',
  success: '#2E6B3F',
  'success-soft': '#E2EFE5',
  warning: '#8A5A00',
  'warning-soft': '#F6EBD3',
  danger: '#A3261B',
  'danger-soft': '#F6E1DE',
  'danger-hover': '#861F16',
  overlay: 'rgba(29,26,22,.45)',
  'shadow-pop': '0 8px 24px rgba(29,26,22,.14), 0 1px 3px rgba(29,26,22,.08)',
} satisfies ColorTokens

export const darkTokens: typeof lightTokens = {
  paper: '#16130F',
  surface: '#201C17',
  sunken: '#1A1713',
  ink: '#EEE8DD',
  'ink-2': '#D3CBBE',
  muted: '#9C9384',
  faint: '#6E6659',
  line: '#2F2A23',
  'line-2': '#40392F',
  accent: '#33528A',
  'accent-hover': '#3D5F9C',
  'accent-text': '#9DB6E3',
  'accent-soft': '#1D2536',
  'accent-soft-ink': '#B8CBEE',
  'accent-line': '#34466B',
  success: '#7FC294',
  'success-soft': '#1C2A20',
  warning: '#E0B860',
  'warning-soft': '#2E2615',
  danger: '#E8857A',
  'danger-soft': '#34201D',
  'danger-hover': '#F09A90',
  overlay: 'rgba(0,0,0,.6)',
  'shadow-pop': '0 8px 24px rgba(0,0,0,.5)',
}

// Cómoda density (docs/design/design-system.html in the workspace repo). Exposed as --ut-* variables.
export const density = {
  cardPadding: '20px 22px',
  mainPadding: '28px 36px',
  gap: '12px',
  navItemPaddingY: '7px',
}

export const densityVariables: Record<string, string> = {
  '--ut-card-padding': density.cardPadding,
  '--ut-main-padding': density.mainPadding,
  '--ut-main-padding-y': '28px',
  '--ut-main-padding-x': '36px',
  '--ut-gap': density.gap,
  '--ut-nav-item-py': density.navItemPaddingY,
}

const toVariables = (tokens: ColorTokens): Record<string, string> =>
  Object.fromEntries(Object.entries(tokens).map(([name, value]) => [`--ut-${name}`, value]))

export const lightVariables = toVariables(lightTokens)
export const darkVariables = toVariables(darkTokens)
