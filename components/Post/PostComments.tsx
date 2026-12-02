import React, { useState } from 'react'
import axios from 'axios'
import Link from 'next/link'
import { InfiniteData, UseQueryResult, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ActionIcon,
  Alert,
  Anchor,
  Box,
  Button,
  Center,
  Group,
  Loader,
  Modal,
  Stack,
  Text,
  Textarea,
} from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { notifications } from '@mantine/notifications'
import { IconTrash } from '@tabler/icons-react'

import ApiErrors from 'utils/string/ApiErrors'
import RelativeTime from './RelativeTime'
import Comment from '@/entities/Comment/Comment'
import CommentsResult from '@/entities/Comment/CommentsResult'
import PostsResult from '@/entities/Post/PostsResult'
import { CommentBodyMaxLength, Comments, CommentsQueryKey } from '@/services/comments'
import { PostsQueryKey } from '@/services/posts'

const isNotFound = (error: Error) => axios.isAxiosError(error) && error.response?.status === 404

export const commentsQueryKey = (projectId: number, postId: number) => [
  CommentsQueryKey,
  projectId,
  postId,
]

interface CommentItemProps {
  comment: Comment
  canDelete: boolean
  onDelete: () => Promise<unknown>
}

const CommentItem = ({ comment, canDelete, onDelete }: CommentItemProps) => {
  const { author } = comment
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await onDelete()
      setConfirming(false)
    } catch {
      // onDelete already told the user; keep the confirmation open to try again
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Box component="li" data-testid="comment-item">
      <Group justify="space-between" gap="xs" wrap="nowrap">
        <Group gap="xs">
          <Anchor
            component={Link}
            href={`/users/${author.id}`}
            size="sm"
            fw={500}
            data-testid="comment-item-author">
            {author.firstName} {author.lastName}
          </Anchor>
          <RelativeTime
            date={comment.creationDate}
            size="xs"
            c="dimmed"
            data-testid="comment-item-date"
          />
        </Group>
        {canDelete && (
          <ActionIcon
            variant="subtle"
            color="red"
            size="sm"
            aria-label="Eliminar comentario"
            data-testid="comment-item-delete"
            onClick={() => setConfirming(true)}>
            <IconTrash size={14} />
          </ActionIcon>
        )}
      </Group>

      {/* Plain text: keep the line breaks as the author wrote them */}
      <Text
        size="sm"
        style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
        data-testid="comment-item-body">
        {comment.body}
      </Text>

      <Modal
        opened={confirming}
        onClose={() => setConfirming(false)}
        title="Eliminar comentario"
        centered>
        <Text>¿Eliminar este comentario?</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={() => setConfirming(false)}>
            Cancelar
          </Button>
          <Button color="red" loading={deleting} onClick={confirmDelete}>
            Eliminar
          </Button>
        </Group>
      </Modal>
    </Box>
  )
}

interface PostCommentsProps {
  projectId: number
  postId: number
  commentsQuery: UseQueryResult<CommentsResult>
  // A member of the project: can write comments
  canComment: boolean
  // The signed-in user, to find their own comments
  currentUserId?: number
  // The project's leader or an admin: can delete any comment
  canModerate?: boolean
}

const PostComments = ({
  projectId,
  postId,
  commentsQuery,
  canComment,
  currentUserId,
  canModerate,
}: PostCommentsProps) => {
  const queryClient = useQueryClient()
  const queryKey = commentsQueryKey(projectId, postId)
  const postsQueryKey = [PostsQueryKey, projectId]
  const [body, setBody] = useState('')
  // On a touch screen there is no Shift+Enter, so Enter adds a line and the button sends
  const isTouch = useMediaQuery('(pointer: coarse)')

  // Keeps the post's count in the feed in step with the comments written and deleted here
  const changeCommentCount = (change: number) =>
    queryClient.setQueryData<InfiniteData<PostsResult>>(postsQueryKey, (current) =>
      current
        ? {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              posts: page.posts.map((post) =>
                post.id === postId
                  ? { ...post, commentCount: Math.max(0, post.commentCount + change) }
                  : post
              ),
            })),
          }
        : current
    )

  const createMutation = useMutation({
    mutationFn: (text: string) => Comments.createComment(projectId, postId, text),
    onSuccess: async (created, sent) => {
      // Empty the field only if nothing was typed while the comment was sent
      setBody((current) => (current === sent ? '' : current))
      // A refetch in flight would overwrite the list without the new comment
      await queryClient.cancelQueries({ queryKey })
      // The API lists comments oldest first, so the new one goes last; a refetch that already
      // finished may have brought it
      queryClient.setQueryData<CommentsResult>(queryKey, (current) => {
        const comments = current?.comments ?? []
        return {
          comments: comments.some((comment) => comment.id === created.id)
            ? comments
            : [...comments, created],
        }
      })
      changeCommentCount(1)
    },
    onError: (error: Error) => {
      // The post is gone: reload the feed so it drops the post
      if (isNotFound(error)) void queryClient.invalidateQueries({ queryKey: postsQueryKey })
      // The text stays in the field so nothing is lost
      notifications.show({
        title: 'Error',
        message: ApiErrors.message(error, 'No pudimos comentar. Intenta de nuevo.'),
        color: 'red',
      })
    },
  })

  const removeFromList = async (commentId: number) => {
    // A refetch in flight would bring the deleted comment back
    await queryClient.cancelQueries({ queryKey })
    queryClient.setQueryData<CommentsResult>(queryKey, (current) =>
      current
        ? { comments: current.comments.filter((comment) => comment.id !== commentId) }
        : current
    )
  }

  const deleteMutation = useMutation({
    mutationFn: (commentId: number) => Comments.deleteComment(projectId, postId, commentId),
    onSuccess: async (_result, commentId) => {
      await removeFromList(commentId)
      changeCommentCount(-1)
    },
    onError: async (error: Error, commentId) => {
      // The comment or its post is already gone: drop it, and reload the list and the feed
      // (which drops a deleted post and has the real count)
      if (isNotFound(error)) {
        await removeFromList(commentId)
        void queryClient.invalidateQueries({ queryKey })
        void queryClient.invalidateQueries({ queryKey: postsQueryKey })
      }
      notifications.show({
        title: 'Error',
        message: ApiErrors.message(error, 'No pudimos eliminar el comentario. Intenta de nuevo.'),
        color: 'red',
      })
    },
  })

  const submit = () => {
    if (!createMutation.isPending && body.trim() !== '') createMutation.mutate(body)
  }

  return (
    <Stack gap="sm" mt="sm" pl="sm" style={{ borderLeft: '2px solid var(--mantine-color-gray-3)' }}>
      {commentsQuery.isPending && (
        <Center data-testid="comment-list-loading">
          <Loader size="sm" />
        </Center>
      )}

      {commentsQuery.isError && (
        <Alert color="red">
          <Group justify="space-between" gap="sm">
            <Text size="sm">No pudimos cargar los comentarios.</Text>
            <Button
              variant="light"
              color="red"
              size="xs"
              loading={commentsQuery.isFetching}
              onClick={() => commentsQuery.refetch()}>
              Reintentar
            </Button>
          </Group>
        </Alert>
      )}

      {commentsQuery.isSuccess && commentsQuery.data.comments.length > 0 && (
        <Box
          component="ul"
          m={0}
          p={0}
          style={{
            listStyle: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--mantine-spacing-sm)',
          }}
          data-testid="comment-list">
          {commentsQuery.data.comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              canDelete={
                !!canModerate ||
                (currentUserId !== undefined && comment.author.id === currentUserId)
              }
              onDelete={() => deleteMutation.mutateAsync(comment.id)}
            />
          ))}
        </Box>
      )}

      {/* Only over a loaded list: the new comment is added to it */}
      {canComment && commentsQuery.isSuccess && (
        <form
          data-testid="comment-form"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}>
          <Group gap="xs" align="flex-end" wrap="nowrap">
            <Textarea
              aria-label="Comentario"
              placeholder="Escribe un comentario"
              value={body}
              onChange={(event) => setBody(event.currentTarget.value)}
              onKeyDown={(event) => {
                // Enter sends; Shift+Enter adds a line break
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing &&
                  !isTouch
                ) {
                  event.preventDefault()
                  submit()
                }
              }}
              maxLength={CommentBodyMaxLength}
              autosize
              minRows={1}
              style={{ flex: 1 }}
            />
            <Button type="submit" disabled={body.trim() === ''} loading={createMutation.isPending}>
              Comentar
            </Button>
          </Group>
        </form>
      )}
    </Stack>
  )
}

export default PostComments
