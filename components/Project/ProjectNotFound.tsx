'use client'
import React from 'react'
import Link from 'next/link'
import { Button } from '@mantine/core'
import { IconFolderOff } from '@tabler/icons-react'
import EmptyState from '@/components/Common/EmptyState/EmptyState'

const ProjectNotFound = () => (
  <EmptyState
    icon={<IconFolderOff size={28} stroke={1.5} />}
    title="No se encontró el proyecto"
    description="Puede que lo hayan eliminado o que el enlace esté incompleto."
    titleOrder={1}
    action={
      <Button component={Link} href="/projects" variant="default">
        Ver proyectos
      </Button>
    }
  />
)

export default ProjectNotFound
