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
      institutions={[{ value: '1', label: 'UTN' }]}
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

// Mantine 9 shows the clear button for an empty string value; the filters pass null instead
describe('ProjectFilterContent selects', () => {
  const clearButton = (label: string) =>
    screen
      .getByRole('combobox', { name: label })
      .closest('.mantine-Input-wrapper')
      ?.querySelector('.mantine-InputClearButton-root')

  beforeEach(() => {
    mockSearchParams = new URLSearchParams('')
    mockPush.mockClear()
  })

  it('should not offer to clear a filter that is empty', () => {
    renderFilter()

    expect(clearButton('Universidad')).toBeNull()
    expect(clearButton('Tipo')).toBeNull()
  })

  it('should offer to clear a filter from the URL, and remove it from the URL when cleared', async () => {
    mockSearchParams = new URLSearchParams('university=1&type=Formal')
    renderFilter()

    expect(clearButton('Tipo')).not.toBeNull()
    await userEvent.click(clearButton('Universidad') as Element)

    expect(mockPush.mock.lastCall[0]).not.toContain('university')
    expect(mockPush.mock.lastCall[0]).toContain('type=Formal')
  })

  it('should drop the regional and the department when the university is cleared', async () => {
    mockSearchParams = new URLSearchParams('university=1&facility=5&department=3&type=Formal')
    renderFilter()

    await userEvent.click(clearButton('Universidad') as Element)

    expect(mockPush.mock.lastCall[0]).toBe('/projects?type=Formal')
  })
})

describe('ProjectFilterContent order', () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams('')
    mockPush.mockClear()
  })

  it.each([
    ['', 'Orden descendente', 'ASC'],
    // A sort field with no order is ascending in the API, so the toggle turns it descending
    ['sortBy=name', 'Orden ascendente', 'DESC'],
  ])('should show the order the API applies for "%s" and toggle it', async (search, name, next) => {
    mockSearchParams = new URLSearchParams(search)
    renderFilter()

    await userEvent.click(screen.getByRole('button', { name }))

    const params = new URL(mockPush.mock.lastCall[0], 'http://localhost').searchParams
    expect(params.get('order')).toBe(next)
  })
})
