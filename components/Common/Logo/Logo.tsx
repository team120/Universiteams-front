import React from 'react'
import Image from 'next/image'

import styles from './Logo.module.css'

interface LogoProps {
  // Side of the mark, in px
  size: number
  // Font size of the wordmark, in px
  fontSize: number
  // Hide the wordmark on the narrowest screens (below 360 px)
  compact?: boolean
  // Only the mark (the header of a visitor on a phone, where the buttons need the room);
  // the control around it still names the logo
  hideWordmark?: boolean
  // Element of the wordmark: a heading where the logo titles the page (the splash screen)
  wordmarkAs?: 'span' | 'h1'
}

// The mark (public/logo.svg) followed by the wordmark, in the ink color of the current mode.
// The mark is decorative: the wordmark, or the control around it, names the logo.
const Logo = ({
  size,
  fontSize,
  compact = false,
  hideWordmark = false,
  wordmarkAs: Wordmark = 'span',
}: LogoProps) => (
  <span className={styles.logo} style={{ gap: Math.round(size * 0.3) }}>
    <Image src="/logo.svg" alt="" width={size} height={size} unoptimized priority />
    {!hideWordmark && (
      <Wordmark
        className={compact ? styles.wordmark : undefined}
        style={{
          fontFamily: 'var(--font-source-serif), "Source Serif 4", Georgia, serif',
          fontWeight: 700,
          fontSize,
          letterSpacing: '-0.01em',
          lineHeight: 1,
          color: 'var(--ut-ink)',
          whiteSpace: 'nowrap',
          margin: 0,
        }}>
        Universiteams
      </Wordmark>
    )}
  </span>
)

export default Logo
