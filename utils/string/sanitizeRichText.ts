import sanitizeHtml from 'sanitize-html'

const alignedTags = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']
const alignment = { 'text-align': [/^(left|right|center|justify)$/] }

// The defaults drop style (and rel on links), which would lose the alignment and link attributes the editor writes
const sanitizeOptions: sanitizeHtml.IOptions = {
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    a: [...(sanitizeHtml.defaults.allowedAttributes.a ?? []), 'rel'],
    ...Object.fromEntries(alignedTags.map((tag) => [tag, ['style']])),
  },
  allowedStyles: Object.fromEntries(alignedTags.map((tag) => [tag, alignment])),
}

// Sanitizes HTML written by (or shown from) the rich text editor, keeping text alignment and link rel
export const sanitizeRichText = (html: string) => sanitizeHtml(html, sanitizeOptions)
