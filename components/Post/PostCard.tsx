import React from 'react'
import Link from 'next/link'
import { Anchor, Badge, Card, Group, Text } from '@mantine/core'

import Dates from 'utils/string/Dates'
import Post from '@/entities/Post/Post'
import { ProjectRole } from '@/entities/Enrollment/Enrollment'

interface PostCardProps {
  post: Post
}

const PostCard = ({ post }: PostCardProps) => {
  const { author } = post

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
        <Text size="sm" c="dimmed" data-testid="post-card-date">
          {Dates.formatTimestampInWords(post.creationDate)}
        </Text>
      </Group>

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
