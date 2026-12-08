import React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Avatar, Button, Card, Group, Loader, Tabs, Text } from '@mantine/core'
import { modals } from '@mantine/modals'
import { IconUsersGroup, IconSend, IconX, IconCheck, IconMail } from '@tabler/icons-react'
import Names from 'utils/string/Names'
import { richTextToPlainText, sanitizeRichText } from 'utils/string/sanitizeRichText'

import { EnrollmentRequestsQueryKey, Projects } from '@/services/projects'
import { EnrollmentRequestShow } from '@/entities/Enrollment/EnrollmentRequestShow'
import Project from '@/entities/Project/Project'

import { EnrollmentInvitationList } from '@/components/Enrollment/Invitation/EnrollmentInvitationList'
import { EnrollmentList } from '@/components/Enrollment/List/EnrollmentList'
import { EnrollmentRequestAdmin } from '@/components/Enrollment/Request/EnrollmentRequestAdmin'
import styles from '@/components/Enrollment/List/EnrollmentList.module.css'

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
            rightSection={<span className={styles.count}>{project.userCount}</span>}>
            Miembros
          </Tabs.Tab>

          {isAdmin && (
            <Tabs.Tab
              value={ProjectDetailsTabs.Requests}
              leftSection={<IconSend />}
              rightSection={<span className={styles.count}>{project.requestEnrollmentCount}</span>}>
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
                  <div className={styles.person}>
                    <Avatar size={32} aria-hidden="true">
                      {Names.initials(request.user.firstName, request.user.lastName)}
                    </Avatar>
                    <div className={styles.personText}>
                      <Text fw={600} size="sm">
                        {request.user.firstName} {request.user.lastName}
                      </Text>
                      {request.user.userAffiliations.length > 0 && (
                        <div className={styles.personMeta}>
                          {request.user.userAffiliations
                            .map((affiliation) => affiliation.researchDepartment.name)
                            .join(', ')}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Plain text, so the requester's name stays the card's only paragraph */}
                  {request.requesterMessage && (
                    <Text component="div" size="sm" mt="sm" lineClamp={3} c="var(--ut-ink-2)">
                      {richTextToPlainText(request.requesterMessage)}
                    </Text>
                  )}

                  <Group justify="flex-end" gap="sm" mt="sm">
                    {request.requesterMessage && (
                      <Button
                        variant="subtle"
                        size="xs"
                        onClick={() => handleViewRequestClick(request)}>
                        Ver solicitud
                      </Button>
                    )}
                    <Button
                      variant="default"
                      size="xs"
                      aria-label="Rechazar solicitud"
                      leftSection={<IconX size={14} aria-hidden="true" />}
                      onClick={() => handleRejectRequestClick(request)}>
                      Rechazar
                    </Button>
                    <Button
                      size="xs"
                      aria-label="Aceptar solicitud"
                      leftSection={<IconCheck size={14} aria-hidden="true" />}
                      onClick={() => handleAcceptRequestClick(request)}>
                      Aceptar
                    </Button>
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
