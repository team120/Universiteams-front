/** @type {import('next').NextConfig} */
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})

module.exports = withBundleAnalyzer({
  reactStrictMode: true,
  // Pages named page.dev.tsx (the style guide) only exist in development: production builds
  // leave them out, so their routes answer 404
  pageExtensions:
    process.env.NODE_ENV === 'production'
      ? ['tsx', 'ts', 'jsx', 'js']
      : ['dev.tsx', 'tsx', 'ts', 'jsx', 'js'],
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
  // BACKEND_PROXY_TARGET is set: leave it unset in production.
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
