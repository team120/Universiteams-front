import UserAffiliation, { UserAffiliationType } from '@/entities/User/UserAffiliation'

// The API sends affiliations without an id (their key is the user and the department)
export const userAffiliation = (departmentId: number, name: string) =>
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

// Silences console.error and returns the React "unique key" warnings logged so far.
// Restore it with jest.restoreAllMocks() in an afterEach.
export const spyOnKeyWarnings = () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})
  return () =>
    consoleError.mock.calls.filter(([message]) => String(message).includes('unique "key" prop'))
}
