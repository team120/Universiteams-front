import '@testing-library/jest-dom/extend-expect'
import { act, render, screen, userEvent } from '../utils/tests'
import TextEditor from '@/components/Common/TextEditor/TextEditor'

// The real editor, not the stub the other editor tests use. Tiptap 3 no longer re-renders the
// component on every transaction; the toolbar must still follow the editor (@mantine/tiptap controls
// subscribe to it themselves).
describe('TextEditor toolbar', () => {
  it('should show a format as active after it is turned on in the editor', async () => {
    render(<TextEditor label="Descripción" onChange={jest.fn()} />)
    const bold = screen.getByRole('button', { name: 'Negrita' })
    expect(bold).not.toHaveAttribute('data-active')

    // A keyboard shortcut changes the editor without any React event, as typing does
    await act(async () => screen.getByRole('textbox', { name: 'Descripción' }).focus())
    await userEvent.keyboard('{Control>}b{/Control}')

    expect(bold).toHaveAttribute('data-active', 'true')
  })
})
