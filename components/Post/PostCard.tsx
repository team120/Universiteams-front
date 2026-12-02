import React, { useState } from 'react'
import Link from 'next/link'
import { ActionIcon, Anchor, Badge, Button, Card, Group, Modal, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'

import Dates from 'utils/string/Dates'
import Post from '@/entities/Post/Post'
import { ProjectRole } from '@/entities/Enrollment/Enrollment'

interface PostCardProps {
  post: Post
  // Shows the delete button: the author, the project's leader or an admin
  canDelete?: boolean
  onDelete?: () => Promise<unknown>
}

const PostCard = ({ post, canDelete, onDelete }: PostCardProps) => {
  const { author } = post
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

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
          <Text size="sm" c="dimmed" data-testid="post-card-date">
            {Dates.formatTimestampInWords(post.creationDate)}
          </Text>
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

      {post.commentCount > 0 && (
        <Text mt="sm" size="sm" c="dimmed" data-testid="post-card-comment-count">
          {post.commentCount === 1 ? '1 comentario' : `${post.commentCount} comentarios`}
        </Text>
      )}
    </Card>
  )
}

export default PostCard
