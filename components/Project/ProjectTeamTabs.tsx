import React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ActionIcon, Badge, Card, Group, Loader, Tabs, Text } from '@mantine/core'
import { modals } from '@mantine/modals'
import {
  IconUsersGroup,
  IconSend,
  IconX,
  IconCheck,
  IconBubbleText,
  IconMail,
} from '@tabler/icons-react'
import { sanitizeRichText } from 'utils/string/sanitizeRichText'

import { EnrollmentRequestsQueryKey, Projects } from '@/services/projects'
import { EnrollmentRequestShow } from '@/entities/Enrollment/EnrollmentRequestShow'
import Project from '@/entities/Project/Project'

import { EnrollmentInvitationList } from '@/components/Enrollment/Invitation/EnrollmentInvitationList'
import { EnrollmentList } from '@/components/Enrollment/List/EnrollmentList'
import { EnrollmentRequestAdmin } from '@/components/Enrollment/Request/EnrollmentRequestAdmin'

export enum ProjectDetailsTabs {
  Members = 'members',
  Requests = 'requests',
  Invitations = 'invitations',
}

interface ProjectTeamTabsProps {
  project: Project
  isAdmin: boolean
}

// The project's members, and for leaders and admins its join requests and invitations
const ProjectTeamTabs = ({ project, isAdmin }: ProjectTeamTabsProps) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const enrollmentRequestsQuery = useQuery({
    queryKey: [EnrollmentRequestsQueryKey, project.id],
    queryFn: () => Projects.getEnrollmentRequests(project.id),
    enabled: isAdmin,
  })

  // Admin-only tabs fall back to the members when the viewer isn't an admin,
  // e.g. from a shared link
  const requestedTab = searchParams.get('activeTab') ?? ProjectDetailsTabs.Members
  const adminOnlyTabs: string[] = [ProjectDetailsTabs.Requests, ProjectDetailsTabs.Invitations]
  const activeTab =
    !isAdmin && adminOnlyTabs.includes(requestedTab) ? ProjectDetailsTabs.Members : requestedTab

  const handleInterestTagClick = (interestId: number) => {
    router.push(`/projects?interest=${interestId}`)
  }

  const handleDepartmentBadgeClick = (
    institutionId: number,
    facilityId: number,
    departmentId: number
  ) => {
    router.push(
      `/projects?university=${institutionId}&facility=${facilityId}&department=${departmentId}`
    )
  }

  const handleViewRequestClick = (request: EnrollmentRequestShow) => {
    modals.open({
      title: `Mensaje de ${request.user.firstName} ${request.user.lastName}`,
      centered: true,
      children: (
        <>
          <div dangerouslySetInnerHTML={{ __html: sanitizeRichText(request.requesterMessage) }} />
        </>
      ),
    })
  }

  const handleAcceptRequestClick = (request: EnrollmentRequestShow) => {
    modals.open({
      title: `Aceptar solicitud de ${request.user.firstName} ${request.user.lastName}`,
      centered: true,
      children: (
        <EnrollmentRequestAdmin projectId={project.id} request={request} action="approve" />
      ),
    })
  }

  const handleRejectRequestClick = (request: EnrollmentRequestShow) => {
    modals.open({
      title: `Rechazar solicitud de ${request.user.firstName} ${request.user.lastName}`,
      centered: true,
      children: <EnrollmentRequestAdmin projectId={project.id} request={request} action="reject" />,
    })
  }

  return (
    <Card p="md" withBorder>
      {/* Only the open tab is mounted, so invitations are fetched when needed */}
      <Tabs
        keepMounted={false}
        value={activeTab}
        onChange={(value) => router.push(`${pathname}?activeTab=${value}`)}>
        <Tabs.List>
          <Tabs.Tab
            value={ProjectDetailsTabs.Members}
            leftSection={<IconUsersGroup />}
            rightSection={
              <Badge color="blue" variant="filled">
                {project.userCount}
              </Badge>
            }>
            Miembros
          </Tabs.Tab>

          {isAdmin && (
            <Tabs.Tab
              value={ProjectDetailsTabs.Requests}
              leftSection={<IconSend />}
              rightSection={
                <Badge color="blue" variant="filled">
                  {project.requestEnrollmentCount}
                </Badge>
              }>
              Solicitudes
            </Tabs.Tab>
          )}

          {isAdmin && (
            <Tabs.Tab value={ProjectDetailsTabs.Invitations} leftSection={<IconMail />}>
              Invitaciones
            </Tabs.Tab>
          )}
        </Tabs.List>

        <Tabs.Panel value={ProjectDetailsTabs.Members}>
          <EnrollmentList
            projectId={project.id}
            enrollments={project.enrollments}
            isAdmin={isAdmin}
          />
        </Tabs.Panel>

        {isAdmin && (
          <Tabs.Panel value={ProjectDetailsTabs.Invitations}>
            <EnrollmentInvitationList projectId={project.id} />
          </Tabs.Panel>
        )}

        {!enrollmentRequestsQuery.isError && enrollmentRequestsQuery.data && (
          <Tabs.Panel value={ProjectDetailsTabs.Requests}>
            {enrollmentRequestsQuery.isLoading && (
              <Tabs.Tab value={ProjectDetailsTabs.Requests}>
                <Loader type="dots" />
              </Tabs.Tab>
            )}
            {!enrollmentRequestsQuery.isLoading &&
              enrollmentRequestsQuery.data.enrollmentRequests.map((request) => (
                <Card
                  key={request.id}
                  p="md"
                  mt="md"
                  withBorder
                  data-testid="enrollment-request-card">
                  <Text size="lg" w={500}>
                    {request.user.firstName} {request.user.lastName}
                  </Text>

                  <Group mt="xs" gap="xs">
                    {request.user.userAffiliations.map((affiliation) => (
                      <Badge
                        key={`${request.user.id}:${affiliation.researchDepartment.id}`}
                        color="pink.6"
                        variant="light"
                        component="button"
                        style={{ cursor: 'pointer' }}
                        onClick={(event) => {
                          event.stopPropagation()
                          handleDepartmentBadgeClick(
                            affiliation.researchDepartment.facility.institution.id,
                            affiliation.researchDepartment.facility.id,
                            affiliation.researchDepartment.id
                          )
                        }}>
                        {affiliation.researchDepartment.facility.institution.abbreviation} |{' '}
                        {affiliation.researchDepartment.facility.abbreviation} |{' '}
                        {affiliation.researchDepartment.name}
                      </Badge>
                    ))}
                  </Group>

                  <Group mt="xs" gap="xs">
                    {request.user.interests.map((interest) => (
                      <Badge
                        variant="dot"
                        key={interest.id}
                        color="blue.6"
                        size="lg"
                        style={{ cursor: 'pointer' }}
                        onClick={(event) => {
                          event.stopPropagation()
                          handleInterestTagClick(interest.id)
                        }}>
                        {interest.name}
                      </Badge>
                    ))}
                  </Group>

                  <Group justify="flex-end" mt="xs">
                    <ActionIcon
                      aria-label="Rechazar solicitud"
                      size="lg"
                      color="red"
                      onClick={() => handleRejectRequestClick(request)}>
                      <IconX />
                    </ActionIcon>
                    <ActionIcon
                      aria-label="Aceptar solicitud"
                      size="lg"
                      color="green"
                      onClick={() => handleAcceptRequestClick(request)}>
                      <IconCheck />
                    </ActionIcon>
                    {request.requesterMessage && (
                      <ActionIcon
                        aria-label="Ver solicitud"
                        size="lg"
                        color="gray"
                        onClick={() => handleViewRequestClick(request)}>
                        <IconBubbleText />
                      </ActionIcon>
                    )}
                  </Group>
                </Card>
              ))}
          </Tabs.Panel>
        )}
      </Tabs>
    </Card>
  )
}

export default ProjectTeamTabs
