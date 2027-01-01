import axios from 'axios'
import Env from 'utils/config/Env'
import { listRequestTimeout } from 'utils/query/listRequestTimeout'
import { keepPreviousData, queryOptions } from '@tanstack/react-query'

import { EnrollmentChangeRole } from '@/entities/Enrollment/EnrollmentChangeRole'
import { EnrollmentInvitationsShow } from '@/entities/Enrollment/EnrollmentInvitationsShow'
import { EnrollmentRequestInput } from '@/entities/Enrollment/EnrollmentRequestInput'
import { EnrollmentRequestsShow } from '@/entities/Enrollment/EnrollmentRequestsShow'
import { Order } from '@/entities/HelpTypes/Order'
import Project from '@/entities/Project/Project'
import { ProjectNewRequest, ProjectNewResponse } from '@/entities/Project/ProjectNew'
import ProjectsResult from '@/entities/Project/ProjectsResult'
import { ProjectSortAttribute, RequestState } from '@/entities/Project/ProjectInList'

const prefix = `${Env.backendAPI}/projects`

export interface GetProjectsInput {
  generalSearchTerm?: string
  institutionId?: number
  facilityId?: number
  researchDepartmentId?: number
  interestIds?: number[]
  userId?: number
  type?: string
  origin?: string
  requestStates?: RequestState[]
  dateFrom?: Date
  isDown?: boolean
  isFavorite?: boolean
  sortBy?: ProjectSortAttribute
  order?: Order
  limit?: number
  offset?: number
}

// The list's path in the API, for the browser and for the server
export const projectsPath = (params?: GetProjectsInput) =>
  '/projects'
    .concat(params ? '?' : '')
    .concat(params?.generalSearchTerm ? `generalSearch=${params.generalSearchTerm}&` : '')
    .concat(params?.institutionId ? `institutionId=${params.institutionId}&` : '')
    .concat(params?.facilityId ? `facilityId=${params.facilityId}&` : '')
    .concat(
      params?.researchDepartmentId ? `researchDepartmentId=${params.researchDepartmentId}&` : ''
    )
    .concat(
      params?.interestIds && params?.interestIds.length > 0
        ? params.interestIds.map((id) => `interestIds=${id}&`).join('')
        : ''
    )
    .concat(params?.userId ? `userId=${params.userId}&` : '')
    .concat(params?.type ? `type=${params.type}&` : '')
    .concat(params?.origin ? `origin=${params.origin}&` : '')
    .concat(
      params?.requestStates && params.requestStates.length > 0
        ? params.requestStates.map((state) => `requestStates=${state}&`).join('')
        : ''
    )
    .concat(params?.dateFrom ? `dateFrom=${params.dateFrom.toISOString()}&` : '')
    .concat(params?.isDown ? `isDown=${params.isDown}&` : '')
    .concat(params?.isFavorite ? `isFavorite=${params.isFavorite}&` : '')
    .concat(params?.sortBy ? `sortBy=${params.sortBy}&` : '')
    .concat(params?.order ? `order=${params.order}&` : '')
    .concat(params?.limit ? `limit=${params.limit}&` : '')
    .concat(params?.offset ? `offset=${params.offset}&` : '')

export const Projects = {
  // Find all projects
  async getProjects(
    params?: GetProjectsInput,
    signal?: AbortSignal
  ): Promise<ProjectsResult | undefined> {
    const result = await axios.get<ProjectsResult>(`${Env.backendAPI}${projectsPath(params)}`, {
      signal,
      timeout: listRequestTimeout,
    })
    return result.data
  },

  async getProject(id: number | undefined): Promise<Project | undefined> {
    if (!id) return

    const result = await axios.get<Project>(`${prefix}/${id}`)
    return result.data
  },

  async newProject(project: ProjectNewRequest): Promise<ProjectNewResponse> {
    // Cast to any because of the way the API is expecting the data
    project.interestsIds = project.interestsIds.map((id) => +id) as any[]
    project.researchDepartmentsIds = project.researchDepartmentsIds.map((id) => +id) as any[]

    const result = await axios.post<ProjectNewResponse>(prefix, project)
    return result.data
  },

  async updateProject(projectId: number, project: ProjectNewRequest): Promise<ProjectNewResponse> {
    const result = await axios.put<ProjectNewResponse>(`${prefix}/${projectId}`, project)
    return result.data
  },

  async deleteProject(projectId: number) {
    await axios.delete(`${prefix}/${projectId}`)
    return
  },

  async favorite(id: number): Promise<void> {
    await axios.post(`${prefix}/${id}/favorite`)
  },

  async unfavorite(id: number): Promise<void> {
    await axios.delete(`${prefix}/${id}/favorite`)
  },

  async requestEnrollment(id: number, enrollmentRequest: EnrollmentRequestInput): Promise<void> {
    await axios.post(`${prefix}/${id}/enroll-request`, enrollmentRequest)
  },

  async updateEnrollmentRequest(
    id: number,
    enrollmentRequest: EnrollmentRequestInput
  ): Promise<void> {
    await axios.put(`${prefix}/${id}/enroll-request`, enrollmentRequest)
  },

  async cancelEnrollmentRequest(id: number): Promise<void> {
    await axios.delete(`${prefix}/${id}/enroll-request`)
  },

  async getEnrollmentRequests(id: number): Promise<EnrollmentRequestsShow> {
    const result = await axios.get<EnrollmentRequestsShow>(`${prefix}/${id}/enroll-requests`)
    return result.data
  },

  async unenroll(id: number, unenrollOptions: Unenroll): Promise<void> {
    await axios.put(`${prefix}/${id}/enrollment/unenroll`, unenrollOptions)
  },

  async ackKick(id: number): Promise<void> {
    await axios.delete(`${prefix}/${id}/enrollment`)
  },

  async approveEnrollmentRequest(
    id: number,
    userId: number,
    adminOptions: EnrollmentRequestInput
  ): Promise<void> {
    await axios.put(`${prefix}/${id}/enroll-requests/${userId}/approve`, adminOptions)
  },

  async rejectEnrollmentRequest(
    id: number,
    userId: number,
    adminOptions: EnrollmentRequestInput
  ): Promise<void> {
    await axios.put(`${prefix}/${id}/enroll-requests/${userId}/reject`, adminOptions)
  },

  async getEnrollmentInvitations(id: number): Promise<EnrollmentInvitationsShow> {
    const result = await axios.get<EnrollmentInvitationsShow>(`${prefix}/${id}/invitations`)
    return result.data
  },

  async createEnrollmentInvitation(
    id: number,
    userId: number,
    invitation: EnrollmentRequestInput
  ): Promise<void> {
    await axios.post(`${prefix}/${id}/invitations/${userId}`, invitation)
  },

  async updateEnrollmentInvitation(
    id: number,
    userId: number,
    invitation: EnrollmentRequestInput
  ): Promise<void> {
    await axios.put(`${prefix}/${id}/invitations/${userId}`, invitation)
  },

  async cancelEnrollmentInvitation(id: number, userId: number): Promise<void> {
    await axios.delete(`${prefix}/${id}/invitations/${userId}`)
  },

  async acceptEnrollmentInvitation(id: number, answer: EnrollmentRequestInput): Promise<void> {
    await axios.put(`${prefix}/${id}/invitation/accept`, answer)
  },

  async declineEnrollmentInvitation(id: number, answer: EnrollmentRequestInput): Promise<void> {
    await axios.put(`${prefix}/${id}/invitation/decline`, answer)
  },

  async revokeEnrollment(
    id: number,
    userId: number,
    adminOptions: EnrollmentRequestInput
  ): Promise<void> {
    await axios.put(`${prefix}/${id}/enrollments/${userId}/kick`, adminOptions)
  },

  async changeEnrollmentRole(
    id: number,
    userId: number,
    changeRoleOptions: EnrollmentChangeRole
  ): Promise<void> {
    await axios.put(`${prefix}/${id}/enrollments/${userId}/change-role`, changeRoleOptions)
  },
}

export const ProjectsQueryKey = 'projects'

export const ProjectQueryOptions = {
  projects: (currentPage: number, projectsPerPage: number, params?: GetProjectsInput) =>
    queryOptions({
      queryKey: [ProjectsQueryKey, params, currentPage, projectsPerPage],
      // The signal cancels a search's request once the next one replaces it
      queryFn: ({ signal }) => Projects.getProjects(params, signal),
      placeholderData: keepPreviousData,
    }),
}

export const EnrollmentRequestsQueryKey = 'enrollmentRequests'

export const EnrollmentInvitationsQueryKey = 'enrollmentInvitations'
