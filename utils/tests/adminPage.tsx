import axios, { AxiosError } from 'axios'
import { ModalsProvider } from '@mantine/modals'
import { Notifications } from '@mantine/notifications'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { render } from './render'

export const mockedAxios = axios as jest.Mocked<typeof axios>

// Routes GET /auth/me and the list endpoint of an admin page; other verbs resolve by default.
export function mockAdminApi(
  listPath: string,
  list: unknown[],
  me: { systemRole: string } | { status: number }
) {
  mockedAxios.get.mockImplementation((url: string) => {
    if (url.includes('/auth/me')) {
      return 'status' in me
        ? Promise.reject(Object.assign(new AxiosError('Unauthorized'), { response: me }))
        : Promise.resolve({ data: { id: 2, ...me } })
    }
    if (url.includes(listPath)) return Promise.resolve({ data: list })
    return Promise.resolve({ data: [] })
  })
  mockedAxios.delete.mockResolvedValue({})
  mockedAxios.put.mockResolvedValue({})
  mockedAxios.post.mockResolvedValue({})
}

export function renderAdminPage(page: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <ModalsProvider>
        <Notifications />
        {page}
      </ModalsProvider>
    </QueryClientProvider>
  )
}
