import { render } from '../utils/tests'
import TextEditor from '@/components/Common/TextEditor/TextEditor'

type UpdateHandler = (props: { editor: typeof mockEditor }) => void

const mockEditor = {
  state: { doc: { textContent: '' } },
  getHTML: jest.fn(),
  handler: undefined as UpdateHandler | undefined,
  on(_event: string, handler: UpdateHandler) {
    this.handler = handler
  },
}

const mockUseEditor = jest.fn((_options: unknown) => mockEditor)

// The real editor needs a browser; this one lets the test fire updates
jest.mock('@tiptap/react', () => ({ useEditor: (options: unknown) => mockUseEditor(options) }))
jest.mock('@mantine/tiptap', () => {
  const Stub = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  return {
    RichTextEditor: new Proxy(Stub, {
      // Only capitalized names are subcomponents; React also reads keys like defaultProps and PropTypes
      get: (target, key) =>
        key in target
          ? target[key as keyof typeof target]
          : typeof key === 'string' && key !== 'PropTypes' && /^[A-Z]/.test(key)
            ? Stub
            : undefined,
    }),
    Link: {},
  }
})

describe('TextEditor', () => {
  beforeEach(() => {
    mockEditor.handler = undefined
  })

  it.each([
    ['an empty editor', '', '<p></p>'],
    ['blank lines', ' \n ', '<p></p><p> </p><p></p>'],
  ])('should send %s as an empty message', (_, textContent, html) => {
    const onChange = jest.fn()
    render(<TextEditor onChange={onChange} />)
    mockEditor.state.doc.textContent = textContent
    mockEditor.getHTML.mockReturnValue(html)

    mockEditor.handler?.({ editor: mockEditor })

    expect(onChange).toHaveBeenCalledWith('')
  })

  it('should give the editable area the label as its accessible name', () => {
    render(<TextEditor label="Mensaje de la invitación" onChange={jest.fn()} />)

    expect(mockUseEditor).toHaveBeenLastCalledWith(
      expect.objectContaining({
        editorProps: {
          attributes: {
            role: 'textbox',
            'aria-multiline': 'true',
            'aria-label': 'Mensaje de la invitación',
          },
        },
      })
    )
  })

  it('should send the HTML of a message', () => {
    const onChange = jest.fn()
    render(<TextEditor onChange={onChange} />)
    mockEditor.state.doc.textContent = 'Hola'
    mockEditor.getHTML.mockReturnValue('<p>Hola</p>')

    mockEditor.handler?.({ editor: mockEditor })

    expect(onChange).toHaveBeenCalledWith('<p>Hola</p>')
  })
})
