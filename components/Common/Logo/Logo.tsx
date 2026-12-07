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
}

// The mark (public/logo.svg) followed by the wordmark, in the ink color of the current mode.
// The mark is decorative: the wordmark, or the control around it, names the logo.
const Logo = ({ size, fontSize, compact = false }: LogoProps) => (
  <span className={styles.logo} style={{ gap: Math.round(size * 0.3) }}>
    <Image src="/logo.svg" alt="" width={size} height={size} unoptimized priority />
    <span
      className={compact ? styles.wordmark : undefined}
      style={{
        fontFamily: 'var(--font-source-serif), "Source Serif 4", Georgia, serif',
        fontWeight: 700,
        fontSize,
        letterSpacing: '-0.01em',
        lineHeight: 1,
        color: 'var(--ut-ink)',
        whiteSpace: 'nowrap',
      }}>
      Universiteams
    </span>
  </span>
)

export default Logo
