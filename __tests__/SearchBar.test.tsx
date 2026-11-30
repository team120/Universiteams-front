import '@testing-library/jest-dom/extend-expect'
import { render, screen, userEvent, waitFor } from '../utils/tests'
import SearchBar from '@/components/Common/SearchBar/SearchBar'

let mockSearch = ''
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/projects',
  useSearchParams: () => new URLSearchParams(mockSearch),
}))

// Longer than the search box's 400 ms debounce
const afterDebounce = { timeout: 1000 }

describe('SearchBar', () => {
  beforeEach(() => {
    mockSearch = ''
    mockPush.mockClear()
  })

  describe('when the page opens with a search in the URL', () => {
    it('should show the search in the box and keep it in the URL', async () => {
      mockSearch = 'generalSearch=cebada&university=1'
      render(<SearchBar />)

      expect(screen.getByRole('textbox')).toHaveValue('cebada')
      await new Promise((resolve) => setTimeout(resolve, 600))
      for (const [url] of mockPush.mock.calls) {
        expect(url).toContain('generalSearch=cebada')
      }
    })
  })

  describe('when the URL search changes while the box stays mounted', () => {
    // The fragment matches the one in the test render helper; without it, rerender remounts the box
    const navigateTo = (rerender: (ui: React.ReactElement) => void, search: string) => {
      mockSearch = search
      rerender(
        <>
          <SearchBar />
        </>
      )
    }

    it('should show the new search in the box, without pushing', async () => {
      mockSearch = 'generalSearch=cebada'
      const { rerender } = render(<SearchBar />)
      expect(screen.getByRole('textbox')).toHaveValue('cebada')

      navigateTo(rerender, 'generalSearch=trigo')

      await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue('trigo'))
      await new Promise((resolve) => setTimeout(resolve, 600))
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should empty the box when the new URL has no search, without pushing', async () => {
      mockSearch = 'generalSearch=cebada'
      const { rerender } = render(<SearchBar />)

      navigateTo(rerender, '')

      await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''))
      await new Promise((resolve) => setTimeout(resolve, 600))
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should still push when the user retypes the search the URL just cleared', async () => {
      mockSearch = 'generalSearch=cebada'
      const { rerender } = render(<SearchBar />)
      await new Promise((resolve) => setTimeout(resolve, 600))
      navigateTo(rerender, '')
      await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''))

      await userEvent.type(screen.getByRole('textbox'), 'cebada')

      await waitFor(
        () => expect(mockPush).toHaveBeenLastCalledWith('/projects?generalSearch=cebada'),
        afterDebounce
      )
    })

    it("should keep what the user typed after the box's own push reaches the URL", async () => {
      const { rerender } = render(<SearchBar />)
      await userEvent.type(screen.getByRole('textbox'), 'cebada')
      await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1), afterDebounce)

      // The user types more while the push is still on its way
      await userEvent.type(screen.getByRole('textbox'), 's')
      navigateTo(rerender, 'generalSearch=cebada')

      expect(screen.getByRole('textbox')).toHaveValue('cebadas')
      await waitFor(
        () => expect(mockPush).toHaveBeenLastCalledWith('/projects?generalSearch=cebadas'),
        afterDebounce
      )
    })
  })

  describe('when the user types a search', () => {
    it('should add it to the URL, keeping the other filters', async () => {
      mockSearch = 'university=1'
      render(<SearchBar />)

      await userEvent.type(screen.getByRole('textbox'), 'cebada')

      await waitFor(
        () =>
          expect(mockPush).toHaveBeenLastCalledWith('/projects?university=1&generalSearch=cebada'),
        afterDebounce
      )
    })
  })

  describe('when the user clears the search', () => {
    it('should remove it from the URL, keeping the other filters', async () => {
      mockSearch = 'generalSearch=cebada&university=1'
      render(<SearchBar />)

      await userEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda', hidden: true }))

      await waitFor(
        () => expect(mockPush).toHaveBeenLastCalledWith('/projects?university=1'),
        afterDebounce
      )
    })
  })
})
