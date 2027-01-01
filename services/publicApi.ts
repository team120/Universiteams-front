import Env from 'utils/config/Env'
import Project from '@/entities/Project/Project'
import { ProjectOrigin, isScraped } from '@/entities/Project/ProjectInList'
import ProjectsResult from '@/entities/Project/ProjectsResult'
import { GetProjectsInput, projectsPath } from './projects'

// The API as a visitor sees it, for server components. The browser uses the other services, which
// send the user's cookies

// Seconds that an answer is reused before asking the API again
export const publicDataLifetime = 300

// Where the browser's requests go through the app's own proxy, the server calls its target
const origin = () => process.env.BACKEND_PROXY_TARGET?.replace(/\/+$/, '') || Env.backendAPI

// undefined when the API answers 404. Any other failure throws, so the page answers 500 and a
// crawler keeps what it has, instead of reading an empty page
const get = async <T>(path: string): Promise<T | undefined> => {
  const response = await fetch(`${origin()}${path}`, {
    next: { revalidate: publicDataLifetime },
    signal: AbortSignal.timeout(10_000),
  })
  if (response.status === 404) return undefined
  if (!response.ok) throw new Error(`The API answered ${response.status} to ${path}`)
  return response.json()
}

const projects = (params: GetProjectsInput) => get<ProjectsResult>(projectsPath(params))

export const PublicApi = {
  projects,
  // Checked here too: an API released before `origin` ignores it, and answers with demo projects
  scrapedProjects: async (params: GetProjectsInput) => {
    const result = await projects({ ...params, origin: ProjectOrigin.Scraped })
    return result?.projects.filter(isScraped) ?? []
  },
  project: (id: number) => get<Project>(`/projects/${id}`),
}
