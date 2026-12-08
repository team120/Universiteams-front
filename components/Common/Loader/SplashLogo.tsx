import React from 'react'

import Logo from '../Logo/Logo'

// Shown while the app first loads, on the paper of the current mode
const SplashLogo = () => {
  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'var(--ut-paper)',
      }}>
      <Logo size={96} fontSize={40} wordmarkAs="h1" />
    </div>
  )
}

export default SplashLogo
