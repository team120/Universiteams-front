import '@testing-library/jest-dom/extend-expect'
import { render, screen, userEvent } from '../utils/tests'
import UserFilterContent from '@/components/User/UserFilterContent'

let mockSearchParams = new URLSearchParams('')
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/users',
  // Stable between renders, as the real one: the filter re-reads the URL when it changes
  useSearchParams: () => mockSearchParams,
}))

const renderFilter = () =>
  render(
    <UserFilterContent
      sortAttributes={[{ value: 'name', label: 'Nombre' }]}
      interests={[]}
      institutions={[{ value: '1', label: 'UTN' }]}
      facilities={[]}
      departments={[]}
    />
  )

// Mantine 9 shows the clear button for an empty string value; the filters pass null instead
describe('UserFilterContent selects', () => {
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

    expect(clearButton('Ordenar por')).toBeNull()
    expect(clearButton('Universidad')).toBeNull()
  })

  it('should offer to clear a filter from the URL, and remove it from the URL when cleared', async () => {
    mockSearchParams = new URLSearchParams('university=1&sortBy=name')
    renderFilter()

    expect(clearButton('Ordenar por')).not.toBeNull()
    await userEvent.click(clearButton('Universidad') as Element)

    expect(mockPush.mock.lastCall[0]).not.toContain('university')
    expect(mockPush.mock.lastCall[0]).toContain('sortBy=name')
  })
})
