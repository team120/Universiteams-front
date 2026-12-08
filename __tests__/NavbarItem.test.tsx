import '@testing-library/jest-dom/extend-expect'
import React from 'react'
import { IconFolders } from '@tabler/icons-react'
import { render, screen, userEvent } from '../utils/tests'
import NavbarItem from '../components/Layout/Navbar/NavbarItem'

describe('NavbarItem', () => {
  it('is a link with a 16 px icon and its text', () => {
    render(<NavbarItem text="Proyectos" link="/projects" icon={IconFolders} />)

    const link = screen.getByRole('link', { name: 'Proyectos' })
    expect(link).toHaveAttribute('href', '/projects')
    expect(link.querySelector('svg')).toHaveAttribute('width', '16')
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(link).not.toHaveAttribute('aria-current')
    expect(link).not.toHaveAttribute('data-active')
  })

  it('marks the current page', () => {
    render(<NavbarItem text="Proyectos" link="/projects" icon={IconFolders} current />)

    const link = screen.getByRole('link', { name: 'Proyectos' })
    expect(link).toHaveAttribute('aria-current', 'page')
    expect(link).toHaveAttribute('data-active', 'true')
  })

  it('calls onClick when followed', async () => {
    const onClick = jest.fn()
    render(<NavbarItem text="Ayuda" link="/help" icon={IconFolders} onClick={onClick} />)

    // jsdom can't load another page
    window.addEventListener('click', (event) => event.preventDefault(), { once: true })
    await userEvent.click(screen.getByRole('link', { name: 'Ayuda' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
