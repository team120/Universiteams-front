import { Editor } from '@tiptap/core'
import { extensions } from '@/components/Common/TextEditor/TextEditor'

// Descriptions are saved as the HTML of the editor; opening and saving one must not change it
const roundTrip = (html: string) => {
  const editor = new Editor({ extensions, content: html })
  const result = editor.getHTML()
  editor.destroy()
  return result
}

describe('TextEditor saved HTML', () => {
  it.each([
    [
      'paragraphs and inline formats',
      '<p>Hola <strong>mundo</strong> <em>cursiva</em> <u>subrayado</u> <s>tachado</s> <code>codigo</code></p>',
    ],
    ['headings', '<h1>Uno</h1><h2>Dos</h2><h3>Tres</h3><h4>Cuatro</h4>'],
    [
      'lists',
      '<ul><li><p>a</p></li><li><p>b</p></li></ul><ol><li><p>uno</p></li><li><p>dos</p></li></ol>',
    ],
    [
      'a link',
      '<p><a target="_blank" rel="noopener noreferrer nofollow" href="https://example.com">enlace</a></p>',
    ],
    [
      'highlight, subscript and superscript',
      '<p><mark>resaltado</mark> H<sub>2</sub>O x<sup>2</sup></p>',
    ],
    [
      'text alignment',
      '<p style="text-align: center;">centro</p><h2 style="text-align: right;">derecha</h2>',
    ],
    ['a quote and a rule', '<blockquote><p>cita</p></blockquote><hr>'],
  ])('should round-trip %s', (_, html) => {
    expect(roundTrip(html)).toBe(html)
  })
})
