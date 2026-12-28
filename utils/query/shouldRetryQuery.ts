import axios from 'axios'

// A 4xx response (not found, forbidden, ...) can't succeed on a retry, so retrying only
// delays showing the error. Network errors and 5xx are retried up to 3 times.
// A request that timed out already kept the user waiting, so it's retried only once.
export const shouldRetryQuery = (failureCount: number, error: unknown): boolean => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return failureCount < 1
    if (status !== undefined && status >= 400 && status < 500) return false
  }
  return failureCount < 3
}
