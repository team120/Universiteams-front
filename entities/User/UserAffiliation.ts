import ResearchDepartment from '@/entities/ResearchDepartment'
import User from './User'

export enum UserAffiliationType {
  Student = 'Student',
  Professor = 'Professor',
  Researcher = 'Researcher',
  Other = 'Other',
}

// The API identifies an affiliation by its user and department; it sends no id
interface UserAffiliation {
  user?: User
  departmentalId?: string
  researchDepartment: ResearchDepartment
  currentType: UserAffiliationType
}

export default UserAffiliation
