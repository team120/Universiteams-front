import '@testing-library/jest-dom/extend-expect'
import React from 'react'
import { render, screen } from '@testing-library/react'
import UserPDF from '@/components/User/UserPDF'
import User from '@/entities/User/User'
import UserAffiliation, { UserAffiliationType } from '@/entities/User/UserAffiliation'

// The PDF primitives only render in the PDF renderer; plain elements are enough to check the content
jest.mock('@react-pdf/renderer', () => ({
  Document: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Page: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  View: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  Image: () => null,
  StyleSheet: { create: <T,>(styles: T) => styles },
}))

// The API sends affiliations without an id (their key is the user and the department)
const affiliation = (departmentId: number, name: string) =>
  ({
    researchDepartment: {
      id: departmentId,
      name,
      abbreviation: name,
      facility: {
        id: 1,
        name: 'Regional Rosario',
        abbreviation: 'FRRo',
        institution: { id: 1, name: 'UTN', abbreviation: 'UTN' },
      },
    },
    currentType: UserAffiliationType.Student,
  }) as UserAffiliation

const user = {
  id: 8,
  firstName: 'Ana',
  lastName: 'Pérez',
  email: 'user8@example.com',
  userAffiliations: [affiliation(1, 'Sistemas'), affiliation(2, 'Civil')],
  interests: [],
  enrollments: [],
} as unknown as User

describe('UserPDF', () => {
  describe('when the user has several affiliations', () => {
    it('should list them without a missing key warning', () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})

      render(<UserPDF user={user} />)

      expect(screen.getByText('Sistemas')).toBeInTheDocument()
      expect(screen.getByText('Civil')).toBeInTheDocument()
      const keyWarnings = consoleError.mock.calls.filter(([message]) =>
        String(message).includes('unique "key" prop')
      )
      consoleError.mockRestore()
      expect(keyWarnings).toEqual([])
    })
  })
})
