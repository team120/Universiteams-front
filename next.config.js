const { PHASE_DEVELOPMENT_SERVER } = require('next/constants')

const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})

/** @type {(phase: string) => import('next').NextConfig} */
module.exports = (phase) =>
  withBundleAnalyzer({
    reactStrictMode: true,
    // Pages named page.dev.tsx (the style guide) only exist in `next dev`: builds leave them out,
    // so their routes answer 404. Keyed on the phase, not NODE_ENV, which a CI or image may set.
    pageExtensions:
      phase === PHASE_DEVELOPMENT_SERVER
        ? ['dev.tsx', 'tsx', 'ts', 'jsx', 'js']
        : ['tsx', 'ts', 'jsx', 'js'],
    async redirects() {
      return [
        {
          source: '/',
          destination: '/projects',
          permanent: true, // Sends a 308 Permanent Redirect status code
        },
      ]
    },
    // Proxies /api to the backend, so the browser sees it as the same site as the frontend and
    // keeps its cookies (WebKit drops cookies from api.localhost). Active only when
    // BACKEND_PROXY_TARGET is set: in dev, and in Vercel previews (terraform/env.tf), whose
    // *.vercel.app hosts aren't the API's site. Production leaves it unset and calls the API
    // directly.
    // Rewrites run after files, so a route handler under src/app/api/ would shadow a backend path.
    async rewrites() {
      const target = process.env.BACKEND_PROXY_TARGET?.replace(/\/+$/, '')
      if (!target) return []
      return [
        {
          source: '/api/:path*',
          destination: `${target}/:path*`,
        },
      ]
    },
  })
