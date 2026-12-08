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

interface ProjectInList {
  id: number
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

export default ProjectInList
