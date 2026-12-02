import '@testing-library/jest-dom/extend-expect'
import { render, screen, spyOnKeyWarnings, userAffiliation } from '../utils/tests'
import UserItem from '@/components/User/UserItem'
import User from '@/entities/User/User'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/users',
  useSearchParams: () => new URLSearchParams(),
}))
jest.mock('@react-pdf/renderer', () => ({ PDFDownloadLink: () => null }))
jest.mock('@/components/User/UserPDF', () => () => null)

const user = {
  id: 8,
  firstName: 'Ana',
  lastName: 'Pérez',
  email: 'user8@example.com',
  userAffiliations: [userAffiliation(1, 'Sistemas'), userAffiliation(2, 'Civil')],
  interests: [],
  enrollments: [],
} as unknown as User

describe('UserItem', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('when the user has several affiliations', () => {
    it('should list them without a missing key warning', () => {
      const keyWarnings = spyOnKeyWarnings()

      render(<UserItem user={user} />)

      expect(screen.getByRole('button', { name: 'UTN | FRRo | Sistemas' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'UTN | FRRo | Civil' })).toBeInTheDocument()
      expect(keyWarnings()).toEqual([])
    })
  })
})
