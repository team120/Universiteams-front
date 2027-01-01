import Env from 'utils/config/Env'
import Project from '@/entities/Project/Project'
import ProjectsResult from '@/entities/Project/ProjectsResult'
import { GetProjectsInput, projectsPath } from './projects'

// The API as a visitor sees it, for server components. The browser uses the other services, which
// send the user's cookies

// Seconds that an answer is reused before asking the API again
export const publicDataLifetime = 300

// Where the browser's requests go through the app's own proxy, the server calls its target
const origin = () => process.env.BACKEND_PROXY_TARGET?.replace(/\/+$/, '') || Env.backendAPI

// undefined when the API has no answer: 404, or 400 from an API released before the `origin` filter.
// Any other failure throws, so the page answers 500 and a
// crawler keeps what it has, instead of reading an empty page
const get = async <T>(path: string): Promise<T | undefined> => {
  const response = await fetch(`${origin()}${path}`, {
    next: { revalidate: publicDataLifetime },
    signal: AbortSignal.timeout(10_000),
  })
  if (response.status === 404 || response.status === 400) return undefined
  if (!response.ok) throw new Error(`The API answered ${response.status} to ${path}`)
  return response.json()
}

export const PublicApi = {
  projects: (params: GetProjectsInput) => get<ProjectsResult>(projectsPath(params)),
  project: (id: number) => get<Project>(`/projects/${id}`),
}
