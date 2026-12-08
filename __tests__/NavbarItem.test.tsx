import '@testing-library/jest-dom/extend-expect'
import React from 'react'
import { render, screen } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import NavbarItem from '../components/Layout/Navbar/NavbarItem'
import Theme from '../src/app/theme'

const renderItem = (ui: React.ReactElement) =>
  render(<MantineProvider theme={Theme}>{ui}</MantineProvider>)

describe('NavbarItem', () => {
  it('AC4: has 7 px vertical padding and keeps its height as a minimum, so a long label can grow it', () => {
    renderItem(
      <>
        <NavbarItem text="Proyectos" />
        <NavbarItem text="Mis solicitudes" small />
      </>
    )
    const [regular, small] = screen.getAllByRole('button')
    // 60 px = 3.75rem and 45 px = 2.8125rem, as a minimum
    expect(regular.getAttribute('style')).toContain('padding-block: var(--ut-nav-item-py)')
    expect(regular.getAttribute('style')).toContain(
      'min-height: calc(3.75rem * var(--mantine-scale))'
    )
    expect(small.getAttribute('style')).toContain('padding-block: var(--ut-nav-item-py)')
    expect(small.getAttribute('style')).toContain(
      'min-height: calc(2.8125rem * var(--mantine-scale))'
    )
    // Not a fixed height: the content (40 px icon + 2 x 7 px, or two text lines) fits in the minimum
    expect(regular.getAttribute('style')).not.toMatch(/(^|;\s)height:/)
    expect(small.getAttribute('style')).not.toMatch(/(^|;\s)height:/)
  })
})
