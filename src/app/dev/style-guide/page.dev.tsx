import React from 'react'
import StyleGuide from '@/components/StyleGuide/StyleGuide'

// Development only: `.dev.tsx` pages exist only in `next dev` (pageExtensions in next.config.js),
// so production builds don't have this route and answer 404
const StyleGuidePage = () => <StyleGuide />

export default StyleGuidePage
