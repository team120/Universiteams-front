import React from 'react'

interface JsonLdProps {
  // A schema.org object, with its @context and @type
  data: Record<string, unknown>
}

// Structured data for search engines. `<` is escaped so a value can't close the script tag
const JsonLd = ({ data }: JsonLdProps) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
  />
)

export default JsonLd
