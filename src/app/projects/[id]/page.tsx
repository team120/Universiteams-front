'use client'
import React, { use } from 'react';
import ProjectDetails from '@/components/Project/ProjectDetails'

interface ProjectDetailsParams {
  // Route params are always strings
  params: Promise<{ id: string }>
}

const ProjectDetailsPage = (props: ProjectDetailsParams) => {
  const params = use(props.params);
  return <ProjectDetails id={Number(params.id)} />
}

export default ProjectDetailsPage
