'use client'
import React from 'react'
import ProjectDetailsSkeleton from '@/components/Project/ProjectDetailsSkeleton'

// Next.js prefetches this with the links to the project, so it shows as soon as one is clicked.
// Without it, the generic loading.tsx of /projects would show instead.
const ProjectLoading = () => <ProjectDetailsSkeleton />

export default ProjectLoading
