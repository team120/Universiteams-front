import '@testing-library/jest-dom/extend-expect'
import React from 'react'
import { render, screen } from '@testing-library/react'
import { spyOnKeyWarnings, userAffiliation } from '../utils/tests'
import UserPDF from '@/components/User/UserPDF'
import User from '@/entities/User/User'

// The PDF primitives only render in the PDF renderer; plain elements are enough to check the content
jest.mock('@react-pdf/renderer', () => ({
  Document: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Page: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  View: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  Image: () => null,
  StyleSheet: { create: <T,>(styles: T) => styles },
}))

const user = {
  id: 8,
  firstName: 'Ana',
  lastName: 'Pérez',
  email: 'user8@example.com',
  userAffiliations: [userAffiliation(1, 'Sistemas'), userAffiliation(2, 'Civil')],
  interests: [],
  enrollments: [],
} as unknown as User

describe('UserPDF', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('when the user has several affiliations', () => {
    it('should list them without a missing key warning', () => {
      const keyWarnings = spyOnKeyWarnings()

      render(<UserPDF user={user} />)

      expect(screen.getByText('Sistemas')).toBeInTheDocument()
      expect(screen.getByText('Civil')).toBeInTheDocument()
      expect(keyWarnings()).toEqual([])
    })
  })
})
