import '@testing-library/jest-dom/extend-expect'
import { render, screen } from '../utils/tests'
import UserItem from '@/components/User/UserItem'
import User from '@/entities/User/User'
import UserAffiliation, { UserAffiliationType } from '@/entities/User/UserAffiliation'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/users',
  useSearchParams: () => new URLSearchParams(),
}))
jest.mock('@react-pdf/renderer', () => ({ PDFDownloadLink: () => null }))
jest.mock('@/components/User/UserPDF', () => () => null)

// The API sends affiliations without an id (their key is the user and the department)
const affiliation = (departmentId: number, name: string) =>
  ({
    researchDepartment: {
      id: departmentId,
      name,
      abbreviation: name,
      facility: {
        id: 1,
        name: 'Regional',
        abbreviation: 'FRRo',
        institution: { id: 1, abbreviation: 'UTN' },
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

describe('UserItem', () => {
  describe('when the user has several affiliations', () => {
    it('should list them without a missing key warning', () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})

      render(<UserItem user={user} />)

      expect(screen.getByRole('button', { name: 'UTN | FRRo | Sistemas' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'UTN | FRRo | Civil' })).toBeInTheDocument()
      const keyWarnings = consoleError.mock.calls.filter(([message]) =>
        String(message).includes('unique "key" prop')
      )
      consoleError.mockRestore()
      expect(keyWarnings).toEqual([])
    })
  })
})
