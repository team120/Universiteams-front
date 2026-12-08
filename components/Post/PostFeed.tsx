import React from 'react'
import Link from 'next/link'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Anchor, Button, Card, Group, Skeleton, Stack, Text, Title } from '@mantine/core'

import { notifications } from '@mantine/notifications'
import { IconInfoCircle } from '@tabler/icons-react'

import ApiErrors from 'utils/string/ApiErrors'
import { Posts, PostsPageSize, PostsQueryKey } from '@/services/posts'
import PostCard from './PostCard'
import PostComposer from './PostComposer'

// Who is looking at the feed; undefined while the current user loads
export type PostFeedViewer = 'member' | 'non-member' | 'visitor'

interface PostFeedProps {
  projectId: number
  viewer?: PostFeedViewer
  // The signed-in user, to find their own posts
  currentUserId?: number
  // The project's leader or an admin: can delete any post
  canModerate?: boolean
  // Shown to non-members who can still ask to join
  onRequestToJoin?: () => void
}

const PostFeed = ({
  projectId,
  viewer,
  currentUserId,
  canModerate,
  onRequestToJoin,
}: PostFeedProps) => {
  const queryClient = useQueryClient()
  const deleteMutation = useMutation({
    mutationFn: (postId: number) => Posts.deletePost(projectId, postId),
    onSuccess: () => {
      notifications.show({ message: 'Publicación eliminada', color: 'green' })
      // Not awaited: the confirmation closes now, and the feed refreshes behind it
      void queryClient.invalidateQueries({ queryKey: [PostsQueryKey, projectId] })
    },
    onError: (error: Error) => {
      notifications.show({
        title: 'Error',
        message: ApiErrors.message(error, 'No pudimos eliminar la publicación. Intenta de nuevo.'),
        color: 'red',
      })
    },
  })

  const postsQuery = useInfiniteQuery({
    queryKey: [PostsQueryKey, projectId],
    queryFn: ({ pageParam }) => Posts.getPosts(projectId, pageParam, PostsPageSize),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((count, page) => count + page.posts.length, 0)
      return loaded < lastPage.postCount ? loaded : undefined
    },
  })

  // Pages are offsets, so a post written or deleted between pages can move into the next one:
  // keep its first copy
  const posts = (postsQuery.data?.pages.flatMap((page) => page.posts) ?? []).filter(
    (post, index, all) => all.findIndex((other) => other.id === post.id) === index
  )
  // Only a later page failed: the loaded posts stay, and the retry asks for that page again
  const nextPageFailed = postsQuery.isFetchNextPageError

  return (
    <Stack gap="md">
      <Title order={2} size="h3">
        Publicaciones
      </Title>

      {viewer === 'member' && <PostComposer projectId={projectId} />}

      {/* The design system's info alert. A note, not an alert: there's nothing new to announce */}
      {viewer === 'non-member' && (
        <Alert role="note" icon={<IconInfoCircle size={20} />}>
          <Group justify="space-between" gap="sm">
            <Text size="sm">Solo los miembros pueden publicar y comentar.</Text>
            {onRequestToJoin && (
              <Button variant="default" size="xs" onClick={onRequestToJoin}>
                Solicitar inscripción
              </Button>
            )}
          </Group>
        </Alert>
      )}

      {viewer === 'visitor' && (
        <Alert role="note" icon={<IconInfoCircle size={20} />}>
          <Group justify="space-between" gap="sm">
            <Text size="sm">Inicia sesión para unirte a este proyecto y participar.</Text>
            <Anchor component={Link} href="/account/login" size="sm">
              Iniciar sesión
            </Anchor>
          </Group>
        </Alert>
      )}

      {postsQuery.isPending && (
        <Stack gap="md" data-testid="post-list-loading">
          {[0, 1, 2].map((index) => (
            <Card key={index} withBorder data-testid="post-list-loading-card">
              {/* Same height as a post header (its 36 px delete button), so the list doesn't jump */}
              <Group mih={36} data-testid="post-list-loading-header">
                <Skeleton height={12} width="40%" radius="xl" />
              </Group>
              <Skeleton height={8} mt="sm" radius="xl" />
              <Skeleton height={8} mt={6} radius="xl" />
              <Skeleton height={8} mt={6} width="70%" radius="xl" />
            </Card>
          ))}
        </Stack>
      )}

      {postsQuery.isError && !nextPageFailed && (
        <Alert color="red">
          <Group justify="space-between" gap="sm">
            <Text size="sm">No pudimos cargar las publicaciones.</Text>
            <Button
              variant="light"
              color="red"
              size="xs"
              loading={postsQuery.isFetching}
              onClick={() => postsQuery.refetch()}>
              Reintentar
            </Button>
          </Group>
        </Alert>
      )}

      {postsQuery.isSuccess && posts.length === 0 && (
        <Card p="xl" withBorder data-testid="post-list-empty">
          <Text fw={500} ta="center">
            Todavía no hay publicaciones
          </Text>
          <Text size="sm" c="dimmed" ta="center" mt="xs">
            {viewer === 'member'
              ? 'Cuéntale al equipo en qué estás trabajando.'
              : 'Cuando los miembros publiquen, lo verás aquí.'}
          </Text>
        </Card>
      )}

      {posts.map((post) => (
        <PostCard
          key={post.id}
          projectId={projectId}
          post={post}
          canComment={viewer === 'member'}
          currentUserId={currentUserId}
          canModerate={canModerate}
          canDelete={
            canModerate || (currentUserId !== undefined && post.author.id === currentUserId)
          }
          onDelete={() => deleteMutation.mutateAsync(post.id)}
        />
      ))}

      {nextPageFailed && (
        <Alert color="red">
          <Group justify="space-between" gap="sm">
            <Text size="sm">No pudimos cargar más publicaciones.</Text>
            <Button
              variant="light"
              color="red"
              size="xs"
              loading={postsQuery.isFetchingNextPage}
              onClick={() => postsQuery.fetchNextPage()}>
              Reintentar
            </Button>
          </Group>
        </Alert>
      )}

      {postsQuery.hasNextPage && !nextPageFailed && (
        <Button
          variant="subtle"
          loading={postsQuery.isFetchingNextPage}
          onClick={() => postsQuery.fetchNextPage()}>
          Ver más publicaciones
        </Button>
      )}
    </Stack>
  )
}

export default PostFeed
