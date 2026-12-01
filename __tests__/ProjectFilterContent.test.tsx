import '@testing-library/jest-dom/extend-expect'
import { render, screen, userEvent } from '../utils/tests'
import ProjectFilterContent from '@/components/Project/ProjectFilterContent'

let mockSearchParams = new URLSearchParams('')
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/projects',
  // Stable between renders, as the real one: the filter re-reads the URL when it changes
  useSearchParams: () => mockSearchParams,
}))

const renderFilter = () =>
  render(
    <ProjectFilterContent
      sortAttributes={[]}
      institutions={[]}
      facilities={[]}
      departments={[]}
      interests={[]}
    />
  )

// The tests run in UTC-3 (jest.global-setup.js), so local midnight is 03:00 UTC
describe('ProjectFilterContent dateFrom', () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams('')
    mockPush.mockClear()
  })

  it('should put the picked day, at local midnight as an ISO string, in the URL', async () => {
    renderFilter()

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Creados desde' }),
      'February 15, 2024'
    )
    await userEvent.tab()

    // The URL is updated as the text turns into a date, so the last push is the final one
    const params = new URL(mockPush.mock.lastCall[0], 'http://localhost').searchParams
    expect(params.get('dateFrom')).toBe('2024-02-15T03:00:00.000Z')
  })

  it('should show the day of the dateFrom in the URL', () => {
    mockSearchParams = new URLSearchParams('dateFrom=2024-02-15T03:00:00.000Z')
    renderFilter()

    expect(screen.getByRole('textbox', { name: 'Creados desde' })).toHaveValue('February 15, 2024')
  })
})
