import React from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'

const NewProjectButton = () => {
  const router = useRouter()

  return (
    <Button
      leftSection={<IconPlus size={16} aria-hidden="true" />}
      onClick={() => router.push('/projects/new')}>
      Nuevo proyecto
    </Button>
  )
}

export default NewProjectButton
