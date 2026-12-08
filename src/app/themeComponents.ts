import {
  ActionIcon,
  Group,
  Stack,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Input,
  InputWrapper,
  Menu,
  Modal,
  Notification,
  Pagination,
  Paper,
  SegmentedControl,
  Switch,
  Table,
  Tabs,
} from '@mantine/core'

// Component defaults of the design system (docs/design/design-system.html, "Botones" to "Tabla de datos").
// Pseudo-classes and states (focus ring, hover, error icon) live in styles/components/_mantine.scss.

// Control heights: 30 px for xs, 36 px for the default size, 42 px for lg.
const heights = (prefix: string, values: [string, string, string, string, string]) =>
  Object.fromEntries(
    ['xs', 'sm', 'md', 'lg', 'xl'].map((size, i) => [`--${prefix}-${size}`, values[i]])
  )

export const CONTROL_HEIGHTS = {
  // Button, Input and SegmentedControl default to `sm`
  sm: ['30px', '36px', '40px', '42px', '48px'],
  // ActionIcon and Pagination default to `md`
  md: ['30px', '32px', '36px', '42px', '48px'],
} satisfies Record<string, [string, string, string, string, string]>

export const themeComponents = {
  Group: Group.extend({ defaultProps: { gap: 'var(--ut-gap)' } }),
  Stack: Stack.extend({ defaultProps: { gap: 'var(--ut-gap)' } }),
  // Mantine 8 shows a dot in the Switch thumb by default
  Switch: Switch.extend({ defaultProps: { withThumbIndicator: false } }),
  Button: Button.extend({
    vars: () => ({
      root: heights('button-height', CONTROL_HEIGHTS.sm),
    }),
    styles: { root: { fontWeight: 600 } },
  }),
  ActionIcon: ActionIcon.extend({
    vars: () => ({ root: heights('ai-size', CONTROL_HEIGHTS.md) }),
  }),
  // Wrapper of TextInput, Textarea, Select, MultiSelect, PasswordInput and DateInput
  Input: Input.extend({
    vars: () => ({ wrapper: heights('input-height', CONTROL_HEIGHTS.sm) }),
    styles: { input: { fontSize: 'var(--mantine-font-size-sm)' } },
  }),
  InputWrapper: InputWrapper.extend({
    styles: {
      label: { fontSize: 'var(--mantine-font-size-sm)', fontWeight: 600 },
      description: { fontSize: 'var(--mantine-font-size-xs)', color: 'var(--ut-muted)' },
      error: { fontSize: 'var(--mantine-font-size-xs)', color: 'var(--ut-danger)' },
    },
  }),
  SegmentedControl: SegmentedControl.extend({
    styles: {
      root: { backgroundColor: 'var(--ut-sunken)', border: '1px solid var(--ut-line)' },
      indicator: { backgroundColor: 'var(--ut-surface)' },
      label: { fontWeight: 500 },
    },
  }),
  Pagination: Pagination.extend({
    vars: () => ({ root: heights('pagination-control-size', CONTROL_HEIGHTS.md) }),
    styles: { control: { fontSize: 'var(--mantine-font-size-sm)', fontWeight: 500 } },
  }),
  Badge: Badge.extend({
    // gray + outline resolves to the muted, line-2 look of the design's default badge
    defaultProps: { variant: 'outline', color: 'gray', radius: 'sm' },
    // 11.5 px only for the default size, so size="lg" badges keep their size
    vars: (_theme, props) => ({
      root: props.size === undefined || props.size === 'md' ? { '--badge-fz': '11.5px' } : {},
    }),
    styles: {
      root: {
        textTransform: 'uppercase',
        letterSpacing: '.08em',
        fontWeight: 600,
      },
    },
  }),
  Tabs: Tabs.extend({
    styles: {
      tab: { fontSize: 'var(--mantine-font-size-sm)' },
      list: { borderColor: 'var(--ut-line)' },
    },
  }),
  Avatar: Avatar.extend({
    styles: {
      placeholder: {
        backgroundColor: 'var(--ut-accent-soft)',
        color: 'var(--ut-accent-soft-ink)',
        fontWeight: 700,
      },
    },
  }),
  Checkbox: Checkbox.extend({
    defaultProps: { radius: 'sm' },
  }),
  Table: Table.extend({
    styles: {
      th: {
        backgroundColor: 'var(--ut-sunken)',
        color: 'var(--ut-muted)',
        fontSize: 'var(--mantine-font-size-xs)',
        fontWeight: 600,
        borderBottom: '1px solid var(--ut-line-2)',
        whiteSpace: 'nowrap',
      },
      td: { borderBottom: '1px solid var(--ut-line)' },
    },
  }),
  Menu: Menu.extend({
    defaultProps: { radius: 'lg' },
    styles: {
      dropdown: {
        backgroundColor: 'var(--ut-surface)',
        border: '1px solid var(--ut-line)',
        boxShadow: 'var(--ut-shadow-pop)',
        padding: 6,
      },
      item: { borderRadius: 'var(--mantine-radius-sm)', fontSize: 'var(--mantine-font-size-sm)' },
    },
  }),
  Modal: Modal.extend({
    defaultProps: {
      radius: 'xl',
      overlayProps: { color: 'var(--ut-overlay)', backgroundOpacity: 1 },
    },
    styles: {
      content: { backgroundColor: 'var(--ut-surface)', boxShadow: 'var(--ut-shadow-pop)' },
      header: { backgroundColor: 'var(--ut-surface)' },
      title: {
        fontFamily: 'var(--mantine-font-family-headings)',
        fontSize: 'var(--mantine-font-size-xl)',
        fontWeight: 600,
      },
    },
  }),
  Notification: Notification.extend({
    defaultProps: { radius: 'md', withBorder: true },
    styles: {
      root: {
        backgroundColor: 'var(--ut-surface)',
        borderColor: 'var(--ut-line)',
        boxShadow: 'var(--ut-shadow-pop)',
      },
      title: { fontWeight: 600, color: 'var(--ut-ink)' },
      description: { color: 'var(--ut-muted)', fontSize: 'var(--mantine-font-size-xs)' },
    },
  }),
  Paper: Paper.extend({
    defaultProps: { radius: 'lg', withBorder: true, shadow: undefined },
    styles: { root: { backgroundColor: 'var(--ut-surface)', borderColor: 'var(--ut-line)' } },
  }),
  Card: Card.extend({
    defaultProps: { radius: 'lg', withBorder: true, shadow: undefined },
    // Without a padding prop: 22 px sideways (so Card.Section margins fit) and 20 px up and down
    // (--ut-card-pad-y, read in styles/components/_mantine.scss). An explicit prop keeps working.
    vars: (_theme, props) => ({
      root:
        props.padding === undefined ? { '--card-padding': '22px', '--ut-card-pad-y': '20px' } : {},
    }),
    styles: { root: { backgroundColor: 'var(--ut-surface)', borderColor: 'var(--ut-line)' } },
  }),
}
