import { QueryClient } from '@tanstack/react-query'
import { shouldRetryQuery } from './shouldRetryQuery'

const createQueryClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: shouldRetryQuery } } })

// The app-wide client, shared so tests can check the real defaults.
export const queryClient = createQueryClient()

// The server renders many visitors' pages at once: each render needs its own cache
export const clientForRender = () =>
  typeof window === 'undefined' ? createQueryClient() : queryClient
