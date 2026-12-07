import { Inter, Source_Serif_4 } from 'next/font/google'

// Self-hosted by next.js at build time: no request goes to Google at runtime
export const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
export const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-source-serif',
  display: 'swap',
})
