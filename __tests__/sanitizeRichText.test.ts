import { richTextToPlainText, sanitizeRichText } from 'utils/string/sanitizeRichText'

describe('sanitizeRichText', () => {
  it.each(['p', 'h1', 'h3', 'h6'])('should keep text-align on %s', (tag) => {
    expect(sanitizeRichText(`<${tag} style="text-align: right">a</${tag}>`)).toBe(
      `<${tag} style="text-align:right">a</${tag}>`
    )
  })

  it('should keep rel on links', () => {
    const html = '<a href="https://example.com" rel="noopener noreferrer">x</a>'
    expect(sanitizeRichText(html)).toBe(html)
  })

  it('should strip other styles, other alignment values, and style on other tags', () => {
    expect(
      sanitizeRichText(
        '<p style="color: red; text-align: center">a</p><p style="text-align: evil">b</p><div style="text-align: center">c</div><script>alert(1)</script>'
      )
    ).toBe('<p style="text-align:center">a</p><p>b</p><div>c</div>')
  })
})

describe('richTextToPlainText', () => {
  it('should keep the text, with a space between blocks and lines', () => {
    expect(
      richTextToPlainText('<h2>Hola</h2><p>Me <b>interesa</b>.<br>Mucho</p><p>Gracias</p>')
    ).toBe('Hola Me interesa. Mucho Gracias')
  })

  it('should decode entities and drop scripts', () => {
    expect(richTextToPlainText('<p>I+D &amp; robots</p><script>alert(1)</script>')).toBe(
      'I+D & robots'
    )
  })
})
