import '@testing-library/jest-dom/extend-expect'
import React from 'react'
import { render, screen } from '@testing-library/react'
import ProjectPDF from '@/components/Project/ProjectPDF'
import Project from '@/entities/Project/Project'

// The PDF primitives only render in the PDF renderer; plain elements are enough to check the content
jest.mock('@react-pdf/renderer', () => ({
  Document: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Page: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  View: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  Image: () => null,
  StyleSheet: { create: <T,>(styles: T) => styles },
}))
jest.mock('react-pdf-html', () => ({
  Html: ({ children }: { children: string }) => <div data-testid="pdf-html">{children}</div>,
}))

const project = (description: string | null) =>
  ({
    id: 1,
    name: 'Proyecto A',
    type: 'Formal',
    language: 'spanish',
    creationDate: '2026-01-01',
    description,
    userCount: 1,
    favoriteCount: 0,
    researchDepartments: [],
    interests: [],
    enrollments: [],
  }) as unknown as Project

describe('ProjectPDF', () => {
  it('should render the project name and the trimmed description', () => {
    render(<ProjectPDF project={project('  <p>Descripción del proyecto</p>  ')} />)

    expect(screen.getByText('Proyecto A')).toBeInTheDocument()
    expect(screen.getByTestId('pdf-html')).toHaveTextContent(/^<p>Descripción del proyecto<\/p>$/)
  })

  it('should render an empty description when the project has none', () => {
    render(<ProjectPDF project={project(null)} />)

    expect(screen.getByText('Proyecto A')).toBeInTheDocument()
    expect(screen.getByTestId('pdf-html')).toBeEmptyDOMElement()
  })

  it('should remove style blocks from the project description', () => {
    render(
      <ProjectPDF
        project={project('<style>p ~ p ~ p {color:red}</style><p>a</p><p>b</p>')}
      />
    )

    const html = screen.getByTestId('pdf-html')

    expect(html.textContent).toBe('<p>a</p><p>b</p>')
    expect(html.textContent).not.toContain('style')
  })
})
