import React, { useId } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'

import { CurrentUserQueryOptions } from '@/services/currentUser'
import NavbarItem from './NavbarItem'
import { isCurrentLink, NavGroup, navGroups } from './navigation'
import styles from './Navbar.module.css'

interface NavbarProps {
  // Called when a link is followed (the phone's drawer closes)
  onNavigate?: () => void
}

const NavbarGroup = ({ group, onNavigate }: { group: NavGroup } & NavbarProps) => {
  const headingId = useId()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  return (
    <div
      role="group"
      aria-labelledby={headingId}
      className={styles.group}
      data-testid="navbar-group">
      <h2 id={headingId} className={styles.heading}>
        {group.heading}
      </h2>
      <ul className={styles.list}>
        {group.links.map((item) => (
          <li key={item.link}>
            <NavbarItem
              text={item.text}
              link={item.link}
              icon={item.icon}
              current={isCurrentLink(item.link, pathname, searchParams)}
              onClick={onNavigate}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

const Navbar = ({ onNavigate }: NavbarProps) => {
  const { data: currentUser } = useQuery(CurrentUserQueryOptions.currentUser())

  return (
    <nav aria-label="Principal" className={styles.nav}>
      {navGroups(currentUser).map((group) => (
        <NavbarGroup key={group.heading} group={group} onNavigate={onNavigate} />
      ))}
    </nav>
  )
}

export default Navbar
