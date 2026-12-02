import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ActionIcon, Anchor, Badge, Button, Card, Group, Modal, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'

import RelativeTime from './RelativeTime'
import Post from '@/entities/Post/Post'
import { ProjectRole } from '@/entities/Enrollment/Enrollment'
import { Comments } from '@/services/comments'
import PostComments, { commentsQueryKey } from './PostComments'

interface PostCardProps {
  projectId: number
  post: Post
  // A member of the project: can write comments
  canComment?: boolean
  // The signed-in user, to find their own comments
  currentUserId?: number
  // The project's leader or an admin: can delete any comment
  canModerate?: boolean
  // Shows the delete button: the author, the project's leader or an admin
  canDelete?: boolean
  onDelete?: () => Promise<unknown>
}

const PostCard = ({
  projectId,
  post,
  canComment = false,
  currentUserId,
  canModerate,
  canDelete,
  onDelete,
}: PostCardProps) => {
  const { author } = post
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(false)

  // Loaded the first time the comments open, and kept while they are closed
  const commentsQuery = useQuery({
    queryKey: commentsQueryKey(projectId, post.id),
    queryFn: () => Comments.getComments(projectId, post.id),
    enabled: commentsOpen,
  })
  // While the thread is open its list is the count; closed, the feed's count is (writes here
  // update both, and a feed refetch brings comments written by others)
  const commentCount =
    commentsOpen && commentsQuery.data ? commentsQuery.data.comments.length : post.commentCount

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await onDelete?.()
      setConfirming(false)
    } catch {
      // onDelete already told the user; keep the confirmation open to try again
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Card component="article" p="md" withBorder data-testid="post-card">
      <Group justify="space-between" gap="xs">
        <Group gap="xs" data-testid="post-card-author">
          <Anchor component={Link} href={`/users/${author.id}`} fw={500}>
            {author.firstName} {author.lastName}
          </Anchor>
          {author.projectRole === ProjectRole.Leader && (
            <Badge color="blue" variant="light" size="sm">
              Líder
            </Badge>
          )}
        </Group>
        <Group gap="xs">
          <RelativeTime
            date={post.creationDate}
            size="sm"
            c="dimmed"
            data-testid="post-card-date"
          />
          {canDelete && (
            <ActionIcon
              variant="subtle"
              color="red"
              aria-label="Eliminar publicación"
              data-testid="post-card-delete"
              onClick={() => setConfirming(true)}>
              <IconTrash size={16} />
            </ActionIcon>
          )}
        </Group>
      </Group>

      <Modal
        opened={confirming}
        onClose={() => setConfirming(false)}
        title="Eliminar publicación"
        centered>
        <Text>¿Eliminar esta publicación? También se eliminarán sus comentarios.</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={() => setConfirming(false)}>
            Cancelar
          </Button>
          <Button color="red" loading={deleting} onClick={confirmDelete}>
            Eliminar
          </Button>
        </Group>
      </Modal>

      {/* Plain text: keep the line breaks as the author wrote them */}
      <Text
        mt="sm"
        style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
        data-testid="post-card-body">
        {post.body}
      </Text>

      <Group mt="sm">
        {/* Stays a button while open, so the thread can close after its last comment goes */}
        {commentCount > 0 || canComment || commentsOpen ? (
          <Button
            variant="subtle"
            size="compact-sm"
            aria-expanded={commentsOpen}
            data-testid="post-card-comment-count"
            onClick={() => setCommentsOpen((open) => !open)}>
            {commentCount === 0
              ? canComment
                ? 'Comentar'
                : 'Sin comentarios'
              : commentCount === 1
                ? '1 comentario'
                : `${commentCount} comentarios`}
          </Button>
        ) : (
          <Text size="sm" c="dimmed" data-testid="post-card-comment-count">
            Sin comentarios
          </Text>
        )}
      </Group>

      {commentsOpen && (
        <PostComments
          projectId={projectId}
          postId={post.id}
          commentsQuery={commentsQuery}
          canComment={canComment}
          currentUserId={currentUserId}
          canModerate={canModerate}
        />
      )}
    </Card>
  )
}

export default PostCard
