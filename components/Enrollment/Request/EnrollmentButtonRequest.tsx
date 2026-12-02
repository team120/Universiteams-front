import React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionIcon, Menu } from '@mantine/core'
import { modals } from '@mantine/modals'
import { notifications } from '@mantine/notifications'

import {
  IconUserPlus,
  IconSend,
  IconTrash,
  IconUserCheck,
  IconUserOff,
  IconPencil,
  IconEye,
  IconMail,
  IconCheck,
  IconX,
} from '@tabler/icons-react'
import { CurrentUserQueryOptions } from '@/services/currentUser'
import { ProjectsQueryKey, Projects } from '@/services/projects'
import { sanitizeRichText } from 'utils/string/sanitizeRichText'

import { EnrollmentInvitationAnswer } from '@/components/Enrollment/Invitation/EnrollmentInvitationAnswer'
import { EnrollmentRequestCancel } from './EnrollmentRequestCancel'
import { EnrollmentRequestCreate } from './EnrollmentRequestCreate'
import { EnrollmentRequestUpdate } from './EnrollmentRequestUpdate'
import { EnrollmentRevoked } from './EnrollmentRevoked'
import { NotLoggedError } from '@/components/Account/NotLoggedError'
import { ManageEnrollInvitationAction, RequestState } from '@/entities/Project/ProjectInList'
import { Unenroll } from './Unenroll'
import { verifyEmailNotification } from '@/components/Account/VerifyEmailNotification'

interface EnrollmentButtonRequestProps {
  projectId: number
  requestState?: RequestState | null
  requesterMessage?: string
  adminMessage?: string
  // Set only when the enrollment is an invitation
  senderName?: string
}

const EnrollmentButtonRequest: React.FC<EnrollmentButtonRequestProps> = (
  props: EnrollmentButtonRequestProps
) => {
  const queryClient = useQueryClient()

  const {
    data: currentUser,
    error: errorCurrentUser,
    isLoading: isLoadingCurrentUser,
  } = useQuery(CurrentUserQueryOptions.currentUser())

  const cancelEnrollmentRequestMutation = useMutation({
    mutationFn: () => Projects.cancelEnrollmentRequest(props.projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ProjectsQueryKey] })
      notifications.show({
        title: 'Solicitud de inscripción cancelada',
        message: 'Tu solicitud de inscripción ha sido cancelada',
      })
    },
  })

  const handleEnrollmentRequestClick = (event: React.MouseEvent) => {
    event.stopPropagation()

    // Wait for the current user instead of treating them as logged out
    if (isLoadingCurrentUser) return

    if (errorCurrentUser || !currentUser) {
      notifications.show({
        title: 'Debes iniciar sesión para solicitar inscripciones',
        color: 'red',
        message: <NotLoggedError action="solicitar inscripciones" />,
      })

      return
    }

    if (currentUser?.isEmailVerified === false) {
      notifications.show(verifyEmailNotification('solicitar inscripciones'))

      return
    }

    modals.open({
      title: 'Solicitar inscripción',
      centered: true,
      children: <EnrollmentRequestCreate projectId={props.projectId} />,
    })
  }

  const handleReviewRequestClick = (event: React.MouseEvent) => {
    event.stopPropagation()

    modals.open({
      title: 'Solicitud de inscripción',
      centered: true,
      children: (
        <EnrollmentRequestUpdate content={props.requesterMessage} projectId={props.projectId} />
      ),
    })
  }

  const handleReviewAdminMessageClick = (event: React.MouseEvent) => {
    event.stopPropagation()

    modals.open({
      title: 'Mensaje del administrador',
      centered: true,
      children: (
        <div dangerouslySetInnerHTML={{ __html: sanitizeRichText(props.adminMessage ?? '') }} />
      ),
    })
  }

  const handleEnrollmentRequestCancelClick = (event: React.MouseEvent) => {
    event.stopPropagation()

    cancelEnrollmentRequestMutation.mutate()
  }

  const handleEnrollmentRejectedClick = (event: React.MouseEvent) => {
    event.stopPropagation()

    modals.open({
      title: 'Solicitud rechazada',
      centered: true,
      children: (
        <EnrollmentRequestCancel
          projectId={props.projectId}
          adminMessage={props.adminMessage}
          requesterMessage={props.requesterMessage}
        />
      ),
    })
  }

  const handleEnrollmentRevokedClick = (event: React.MouseEvent) => {
    event.stopPropagation()

    modals.open({
      title: 'Inscripción revocada',
      centered: true,
      children: <EnrollmentRevoked projectId={props.projectId} adminMessage={props.adminMessage} />,
    })
  }

  const handleViewInvitationClick = (event: React.MouseEvent) => {
    event.stopPropagation()

    modals.open({
      title: `Invitación de ${props.senderName}`,
      centered: true,
      children: props.adminMessage ? (
        <div dangerouslySetInnerHTML={{ __html: sanitizeRichText(props.adminMessage) }} />
      ) : (
        'La invitación no incluye un mensaje'
      ),
    })
  }

  const handleAnswerInvitationClick = (
    event: React.MouseEvent,
    action: ManageEnrollInvitationAction
  ) => {
    event.stopPropagation()

    // Wait for the current user instead of treating them as logged out
    if (isLoadingCurrentUser) return

    if (errorCurrentUser || !currentUser) {
      notifications.show({
        title: 'Debes iniciar sesión para responder invitaciones de inscripción',
        color: 'red',
        message: <NotLoggedError action="responder invitaciones de inscripción" />,
      })

      return
    }

    if (currentUser.isEmailVerified === false) {
      notifications.show(verifyEmailNotification('responder invitaciones de inscripción'))

      return
    }

    modals.open({
      title: action === 'accept' ? 'Aceptar invitación' : 'Declinar invitación',
      centered: true,
      children: <EnrollmentInvitationAnswer projectId={props.projectId} action={action} />,
    })
  }

  const handleUnenrollClick = (event: React.MouseEvent) => {
    event.stopPropagation()

    modals.open({
      title: 'Darse de baja del proyecto',
      centered: true,
      children: <Unenroll projectId={props.projectId} />,
    })
  }

  switch (props.requestState) {
    case RequestState.Unenrolled:
    case RequestState.Declined:
    case undefined:
    case null:
      return (
        <ActionIcon
          variant="transparent"
          aria-label="Solicitar inscripción"
          onClick={handleEnrollmentRequestClick}
          size="lg"
          color="gray">
          <IconUserPlus />
        </ActionIcon>
      )
    case RequestState.Rejected:
      return (
        <ActionIcon
          variant="transparent"
          aria-label="Has sido rechazado"
          onClick={handleEnrollmentRejectedClick}
          size="lg"
          color="red">
          <IconUserOff />
        </ActionIcon>
      )
    case RequestState.Kicked:
      return (
        <ActionIcon
          variant="transparent"
          aria-label="Has sido expulsado"
          onClick={handleEnrollmentRevokedClick}
          size="lg"
          color="red">
          <IconUserOff />
        </ActionIcon>
      )
    case RequestState.Pending:
      if (props.senderName) {
        return (
          <Menu position="bottom" offset={0}>
            <Menu.Target>
              <ActionIcon
                variant="transparent"
                aria-label="Opciones de invitación"
                size="lg"
                color="green"
                onClick={(event) => event.stopPropagation()}>
                <IconMail />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item leftSection={<IconEye size={14} />} onClick={handleViewInvitationClick}>
                Ver invitación
              </Menu.Item>
              <Menu.Item
                leftSection={<IconCheck size={14} />}
                onClick={(event) => handleAnswerInvitationClick(event, 'accept')}>
                Aceptar invitación
              </Menu.Item>
              <Menu.Item
                leftSection={<IconX color="red" size={14} />}
                onClick={(event) => handleAnswerInvitationClick(event, 'decline')}>
                Declinar invitación
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        )
      }

      return (
        <Menu position="bottom" offset={0}>
          <Menu.Target>
            <ActionIcon
              variant="transparent"
              aria-label="Opciones de solicitud"
              size="lg"
              color="blue"
              onClick={(event) => event.stopPropagation()}>
              <IconSend />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {props.requesterMessage && (
              <Menu.Item leftSection={<IconPencil size={14} />} onClick={handleReviewRequestClick}>
                Revisar solicitud
              </Menu.Item>
            )}
            <Menu.Item
              leftSection={<IconTrash color="red" size={14} />}
              onClick={handleEnrollmentRequestCancelClick}>
              Cancelar solicitud
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      )
    case RequestState.Accepted:
      return (
        <Menu position="bottom" offset={0}>
          <Menu.Target>
            <ActionIcon
              variant="transparent"
              aria-label="Ver opciones de inscripción"
              size="lg"
              color="blue"
              onClick={(event) => event.stopPropagation()}>
              <IconUserCheck />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {props.adminMessage && (
              <Menu.Item
                leftSection={<IconEye size={14} />}
                onClick={handleReviewAdminMessageClick}>
                Ver mensaje del administrador
              </Menu.Item>
            )}
            <Menu.Item
              leftSection={<IconTrash color="red" size={14} />}
              onClick={handleUnenrollClick}>
              Cancelar inscripción
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      )
    default:
      return <></>
  }
}

export default EnrollmentButtonRequest
