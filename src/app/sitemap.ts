import type { MetadataRoute } from 'next'
import Env from '../../utils/config/Env'

// Only indexable pages: none with noindex, and no redirects (such as /)
const paths = ['/about', '/help']

const sitemap = (): MetadataRoute.Sitemap =>
  paths.map((path) => ({ url: new URL(path, Env.siteUrl).href }))

export default sitemap
