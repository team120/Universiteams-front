import type { MetadataRoute } from 'next'
import Env from '../../utils/config/Env'

// Nothing is disallowed: a crawler has to read a page to see its noindex
const robots = (): MetadataRoute.Robots => ({
  rules: { userAgent: '*', allow: '/' },
  sitemap: new URL('/sitemap.xml', Env.siteUrl).href,
})

export default robots
