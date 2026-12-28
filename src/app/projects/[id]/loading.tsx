'use client'
import React from 'react'
import ProjectDetailsSkeleton from '@/components/Project/ProjectDetailsSkeleton'

// Next.js prefetches this with the links to the project, so it shows as soon as one is clicked.
// The app-wide loading.tsx can't: its boundary is above /projects, which stays on screen
// until the server answers.
const ProjectLoading = () => <ProjectDetailsSkeleton />

export default ProjectLoading
