import React from 'react'
import Link from 'next/link'
import { Icon } from '@tabler/icons-react'

import styles from './Navbar.module.css'

interface NavbarItemProps {
  text: string
  link: string
  icon: Icon
  // The current page: accent bar, bold, and aria-current
  current?: boolean
  onClick?: () => void
}

const NavbarItem = ({ text, link, icon: ItemIcon, current = false, onClick }: NavbarItemProps) => (
  <Link
    href={link}
    className={styles.item}
    data-testid="navbar-item"
    aria-current={current ? 'page' : undefined}
    data-active={current || undefined}
    onClick={onClick}>
    <ItemIcon size={16} aria-hidden className={styles.icon} />
    <span className={styles.text}>{text}</span>
  </Link>
)

export default NavbarItem
