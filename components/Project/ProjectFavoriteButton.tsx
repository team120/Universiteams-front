import React from 'react'
import { Button, ButtonProps } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { IconHeart, IconHeartFilled } from '@tabler/icons-react'

import { NotLoggedError } from '@/components/Account/NotLoggedError'
import { verifyEmailNotification } from '@/components/Account/VerifyEmailNotification'
import ProjectInList from '@/entities/Project/ProjectInList'
import { CurrentUserQueryOptions } from '@/services/currentUser'
import { Projects, ProjectsQueryKey } from '@/services/projects'

interface ProjectFavoriteButtonProps extends Pick<ButtonProps, 'size' | 'className'> {
  project: ProjectInList
}

const ProjectFavoriteButton = ({ project, ...buttonProps }: ProjectFavoriteButtonProps) => {
  const queryClient = useQueryClient()
  const { data: currentUser, error: errorCurrentUser } = useQuery(
    CurrentUserQueryOptions.currentUser()
  )

  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (errorCurrentUser || !currentUser) {
        notifications.show({
          title: 'Debes iniciar sesión para guardar proyectos',
          color: 'red',
          message: <NotLoggedError action="guardar proyectos" />,
        })

        return Promise.reject('User not logged in')
      }

      if (currentUser?.isEmailVerified === false) {
        notifications.show(verifyEmailNotification('guardar proyectos'))

        return Promise.reject('Email not verified')
      }

      return project.isFavorite ? Projects.unfavorite(project.id) : Projects.favorite(project.id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ProjectsQueryKey] })
    },
  })

  return (
    <Button
      variant="default"
      aria-label="Guardar en marcadores"
      aria-pressed={project.isFavorite === true}
      leftSection={
        project.isFavorite ? (
          <IconHeartFilled size={16} color="var(--ut-danger)" aria-hidden="true" />
        ) : (
          <IconHeart size={16} aria-hidden="true" />
        )
      }
      onClick={() => favoriteMutation.mutate()}
      {...buttonProps}>
      {project.favoriteCount}
    </Button>
  )
}

export default ProjectFavoriteButton
