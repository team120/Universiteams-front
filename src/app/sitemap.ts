import type { MetadataRoute } from 'next'
import { catalogPaths } from '../../utils/catalog/catalog'
import Env from '../../utils/config/Env'

// Only indexable pages: none with noindex, and no redirects (such as /)
const paths = ['/about', '/help', ...catalogPaths]

const sitemap = (): MetadataRoute.Sitemap =>
  paths.map((path) => ({ url: new URL(path, Env.siteUrl).href }))

export default sitemap
