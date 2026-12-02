import React, { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Group, Text, Textarea } from '@mantine/core'
import { notifications } from '@mantine/notifications'

import ApiErrors from 'utils/string/ApiErrors'
import { Posts, PostBodyMaxLength, PostsQueryKey } from '@/services/posts'

interface PostComposerProps {
  projectId: number
}

const PostComposer = ({ projectId }: PostComposerProps) => {
  const queryClient = useQueryClient()
  const [body, setBody] = useState('')

  const createMutation = useMutation({
    mutationFn: () => Posts.createPost(projectId, body),
    onSuccess: async () => {
      setBody('')
      notifications.show({ title: 'Publicación creada', message: '', color: 'green' })
      await queryClient.invalidateQueries({ queryKey: [PostsQueryKey, projectId] })
    },
    onError: (error: Error) => {
      // The text stays in the text area so nothing is lost
      notifications.show({
        title: 'Error',
        message: ApiErrors.message(error, 'No pudimos publicar. Intenta de nuevo.'),
        color: 'red',
      })
    },
  })

  return (
    <Card p="md" withBorder data-testid="post-composer">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (!createMutation.isPending && body.trim() !== '') createMutation.mutate()
        }}>
        <Textarea
          label="Nueva publicación"
          placeholder="Comparte un avance, una idea o una pregunta con el equipo"
          value={body}
          onChange={(event) => setBody(event.currentTarget.value)}
          maxLength={PostBodyMaxLength}
          autosize
          minRows={3}
        />
        <Group justify="space-between" mt="sm">
          <Text size="sm" c="dimmed" data-testid="post-composer-counter">
            {body.length} / {PostBodyMaxLength}
          </Text>
          <Button type="submit" disabled={body.trim() === ''} loading={createMutation.isPending}>
            Publicar
          </Button>
        </Group>
      </form>
    </Card>
  )
}

export default PostComposer
