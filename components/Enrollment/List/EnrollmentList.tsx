import React from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ActionIcon, Avatar, Card, Menu, Text, useMantineColorScheme } from '@mantine/core'
import { modals } from '@mantine/modals'
import { IconDots, IconHierarchy3, IconTrash } from '@tabler/icons-react'

import { CurrentUserQueryOptions } from '@/services/currentUser'
import Localize from 'utils/string/Localize'
import Names from 'utils/string/Names'
import styles from './EnrollmentList.module.css'

import Enrollment, { ProjectRole } from '@/entities/Enrollment/Enrollment'
import { EnrollmentChangeRoleForm } from './EnrollmentChangeRole'
import { EnrollmentRevoke } from './EnrollmentRevoke'

interface EnrollmentListProps {
  projectId: number
  enrollments: Enrollment[]
  isAdmin: boolean
}

export const EnrollmentList: React.FC<EnrollmentListProps> = ({
  projectId,
  enrollments,
  isAdmin,
}: EnrollmentListProps) => {
  const { colorScheme } = useMantineColorScheme()
  const router = useRouter()

  const { data: currentUser } = useQuery(CurrentUserQueryOptions.currentUser())

  const handleMemberClick = (userId: number) => {
    router.push(`/users/${userId}`)
  }

  const handleRevokeEnrollment = (enrollment: Enrollment) => {
    modals.open({
      title: 'Revocar inscripción',
      centered: true,
      children: <EnrollmentRevoke projectId={projectId} enrollment={enrollment} />,
    })
  }

  const handleChangeRole = (enrollment: Enrollment) => {
    modals.open({
      title: 'Cambiar rol',
      centered: true,
      children: (
        <EnrollmentChangeRoleForm
          projectId={projectId}
          currentRole={enrollment.role}
          enrollment={enrollment}
        />
      ),
    })
  }

  return (
    <>
      {enrollments.map((enrollment) => (
        <Card
          key={enrollment.id}
          data-testid="project-member"
          p="md"
          mt="md"
          withBorder
          className={`${styles.memberCard} ${
            colorScheme == 'dark' ? styles.memberCardDark : styles.memberCardLight
          }`}
          onClick={() => handleMemberClick(enrollment.user.id)}>
          <div className={styles.person}>
            <Avatar size={32} aria-hidden="true">
              {Names.initials(enrollment.user.firstName, enrollment.user.lastName)}
            </Avatar>
            <div className={styles.personText}>
              <Text fw={600} size="sm">
                {enrollment.user.firstName} {enrollment.user.lastName}
              </Text>
              <div className={styles.personMeta}>
                <span
                  className={
                    enrollment.role === ProjectRole.Member ? undefined : styles.roleManager
                  }>
                  {Localize.projectRole(enrollment.role)}
                </span>
                {enrollment.user.userAffiliations.length > 0 && (
                  <span className={styles.dot}>
                    {enrollment.user.userAffiliations
                      .map((affiliation) => affiliation.researchDepartment.name)
                      .join(', ')}
                  </span>
                )}
              </div>
            </div>
            {isAdmin &&
              currentUser?.id !== enrollment.user.id &&
              enrollment.role !== ProjectRole.Leader && (
                <Menu shadow="md" width={200}>
                  <Menu.Target>
                    <ActionIcon
                      variant="transparent"
                      aria-label="Ver opciones para esta inscripción"
                      size="lg"
                      color="gray"
                      onClick={(event) => {
                        event.stopPropagation()
                      }}>
                      <IconDots />
                    </ActionIcon>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Item
                      onClick={(event) => {
                        event.stopPropagation()
                        handleRevokeEnrollment(enrollment)
                      }}
                      leftSection={<IconTrash color="var(--ut-danger)" />}>
                      Revocar inscripción
                    </Menu.Item>
                    <Menu.Item
                      onClick={(event) => {
                        event.stopPropagation()
                        handleChangeRole(enrollment)
                      }}
                      leftSection={<IconHierarchy3 color="var(--ut-muted)" />}>
                      Cambiar rol
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              )}
          </div>
        </Card>
      ))}
    </>
  )
}
