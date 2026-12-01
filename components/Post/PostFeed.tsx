import React from 'react'
import Link from 'next/link'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Alert, Anchor, Button, Card, Group, Skeleton, Stack, Text, Title } from '@mantine/core'

import { Posts, PostsPageSize, PostsQueryKey } from '@/services/posts'
import PostCard from './PostCard'

// Who is looking at the feed; undefined while the current user loads
export type PostFeedViewer = 'member' | 'non-member' | 'visitor'

interface PostFeedProps {
  projectId: number
  viewer?: PostFeedViewer
  // Shown to non-members who can still ask to join
  onRequestToJoin?: () => void
}

const PostFeed = ({ projectId, viewer, onRequestToJoin }: PostFeedProps) => {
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

      {viewer === 'non-member' && (
        <Card p="md" withBorder>
          <Group justify="space-between" gap="sm">
            <Text>Solo los miembros pueden publicar y comentar.</Text>
            {onRequestToJoin && (
              <Button variant="light" onClick={onRequestToJoin}>
                Unirme al proyecto
              </Button>
            )}
          </Group>
        </Card>
      )}

      {viewer === 'visitor' && (
        <Card p="md" withBorder>
          <Group justify="space-between" gap="sm">
            <Text>Inicia sesión para unirte a este proyecto y participar.</Text>
            <Anchor component={Link} href="/account/login">
              Iniciar sesión
            </Anchor>
          </Group>
        </Card>
      )}

      {postsQuery.isPending && (
        <Stack gap="md" data-testid="post-list-loading">
          {[0, 1, 2].map((index) => (
            <Card key={index} p="md" withBorder data-testid="post-list-loading-card">
              <Skeleton height={12} width="40%" radius="xl" />
              <Skeleton height={8} mt="md" radius="xl" />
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
        <PostCard key={post.id} post={post} />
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
