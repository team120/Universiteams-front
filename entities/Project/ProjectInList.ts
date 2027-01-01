import Enrollment from '@/entities/Enrollment/Enrollment'
import Interest from '@/entities/Interest'
import ResearchDepartment from '@/entities/ResearchDepartment'
import Language from '@/entities/HelpTypes/Language'

export enum ProjectSortAttribute {
  Name = 'name',
  CreationDate = 'creationDate',
  RequestEnrollmentCount = 'requestEnrollmentCount',
}

export enum RequestState {
  Pending = 'Pending',
  Accepted = 'Accepted',
  Rejected = 'Rejected', // The admin or leader rejected the enrollment request
  Declined = 'Declined', // The user declined the enrollment invitation
  Unenrolled = 'Unenrolled',
  Kicked = 'Kicked',
}

export type ManageEnrollRequestAction = 'approve' | 'reject'
export type ManageEnrollInvitationAction = 'accept' | 'decline'

export enum ProjectOrigin {
  // Published here by its members
  Native = 'native',
  // Read from a university's public list. It has no members here and takes no requests
  Scraped = 'scraped',
}

// A public list where a scraped project was read
export interface ProjectSource {
  id: string
  name: string
  // The project's own page or file when it has one, or the list
  url: string
  // The day it was last read (YYYY-MM-DD)
  readOn: string
}

interface ProjectInList {
  id: number
  origin?: ProjectOrigin
  // Set only on scraped projects, from here to `sources`
  externalCode?: string | null
  startDate?: string | null
  director?: string | null
  coDirector?: string | null
  // The most specific first
  sources?: ProjectSource[]
  name: string
  // A short description for the card; null when the project has none
  summary?: string | null
  type: string
  language: Language
  web?: string
  userCount: number
  favoriteCount: number
  creationDate: string
  endDate: string
  isDown: boolean
  isFavorite?: boolean
  requestState?: RequestState
  requesterMessage?: string
  adminMessage?: string
  // Set only when the current user's enrollment is an invitation
  senderName?: string
  requestEnrollmentCount?: number
  researchDepartments: ResearchDepartment[]
  interests: Interest[]
  enrollments: Enrollment[]
}

export type Scraped<P extends ProjectInList> = P & {
  origin: ProjectOrigin.Scraped
  externalCode: string
  startDate: string
  director: string
  sources: ProjectSource[]
}

export const isScraped = <P extends ProjectInList>(project: P): project is Scraped<P> =>
  project.origin === ProjectOrigin.Scraped

export default ProjectInList
