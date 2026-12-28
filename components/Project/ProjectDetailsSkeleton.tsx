import React from 'react'
import { Card, Container, Group, Skeleton, Stack } from '@mantine/core'

import styles from './ProjectDetails.module.css'

// Breadcrumb, title, meta and actions, then two posts
const ProjectDetailsSkeleton = () => (
  <Container size={1800} px="md" mb="md" data-testid="project-detail-skeleton">
    <Stack gap="md" className={styles.header}>
      <Skeleton height={12} width={160} />
      <Skeleton height={32} width="60%" />
      <Skeleton height={14} width="45%" />
      <Group gap="sm">
        <Skeleton height={36} width={170} />
        <Skeleton height={36} width={64} />
      </Group>
    </Stack>
    <Stack gap="md" mt="xl">
      {[0, 1].map((index) => (
        <Card key={index} data-testid="post-skeleton">
          <Skeleton height={12} width="40%" />
          <Skeleton height={8} mt="md" />
          <Skeleton height={8} mt={6} />
          <Skeleton height={8} mt={6} width="70%" />
        </Card>
      ))}
    </Stack>
  </Container>
)

export default ProjectDetailsSkeleton
