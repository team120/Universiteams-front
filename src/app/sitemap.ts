import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { ProjectOrigin } from '@/entities/Project/ProjectInList'
import { PublicApi } from '@/services/publicApi'
import { facilityHref } from 'utils/project/scrapedProject'
import Env from '../../utils/config/Env'

// Only indexable pages: none with noindex, and no redirects (such as /)
const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
  // Per request: a build has no API to read
  await connection()
  // The API lists the finished projects apart
  const [current, finished] = await Promise.all(
    [false, true].map(async (isDown) => {
      const result = await PublicApi.projects({ origin: ProjectOrigin.Scraped, isDown })
      return result?.projects ?? []
    })
  )
  const paths = [
    '/about',
    '/help',
    // A list shows the current projects, so without them it isn't indexable
    ...(current.length > 0 ? ['/projects'] : []),
    ...new Set(current.flatMap((project) => facilityHref(project) ?? [])),
    ...[...current, ...finished].map(({ id }) => `/projects/${id}`),
  ]
  return paths.map((path) => ({ url: new URL(path, Env.siteUrl).href }))
}

export default sitemap
