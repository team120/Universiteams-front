import React, { Suspense } from 'react'
import ProjectInList from '@/entities/Project/ProjectInList'
import ProjectItem from './ProjectItem'
import styles from './ProjectsList.module.css'
import SkeletonFull from '../Common/Loader/SkeletonFull'
import InfoMessage from '../Common/InfoMessage/InfoMessage'

interface ProjectsListProps {
  projects?: ProjectInList[]
}

const ProjectsList = ({ projects }: ProjectsListProps) => {
  if (projects === undefined) return <SkeletonFull />
  if (projects.length == 0) return <InfoMessage text="No se encontraron proyectos" type="info" />

  return (
    <Suspense fallback={<SkeletonFull />}>
      {/* Safari drops the list role from a ul with list-style: none */}
      <ul role="list" className={styles.list}>
        {projects.map((project) => (
          <li key={project.id}>
            <ProjectItem project={project} />
          </li>
        ))}
      </ul>
    </Suspense>
  )
}

export default ProjectsList
