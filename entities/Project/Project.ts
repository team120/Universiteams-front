import ProjectInList from './ProjectInList'

interface Project extends ProjectInList {
  // Optional in the API, which returns null when it's missing
  description: string | null
}

export default Project
