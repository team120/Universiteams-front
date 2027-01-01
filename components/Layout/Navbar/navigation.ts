import {
  Icon,
  IconBuilding,
  IconBooks,
  IconBulb,
  IconFolderHeart,
  IconFolders,
  IconHelp,
  IconMapPin,
  IconSchool,
  IconSend,
  IconTent,
  IconUsers,
} from '@tabler/icons-react'

import { CurrentUserInfo, UserSystemRole } from '@/services/currentUser'
import { ProjectSortAttribute, RequestState } from '@/entities/Project/ProjectInList'

export interface NavLink {
  text: string
  link: string
  icon: Icon
}

export interface NavGroup {
  heading: string
  links: NavLink[]
}

const myProjectsLink = `/projects?requestState=${RequestState.Accepted}&requestState=${RequestState.Kicked}&sortBy=${ProjectSortAttribute.RequestEnrollmentCount}&inAscendingOrder=false`
const myRequestsLink = `/projects?requestState=${RequestState.Pending}&requestState=${RequestState.Rejected}`
const favoritesLink = '/projects?isFavorite=true'

// The sidebar's groups, with the links each user sees (visitors, users, and admins)
export const navGroups = (currentUser: CurrentUserInfo | null | undefined): NavGroup[] => {
  const groups: NavGroup[] = []
  if (currentUser) {
    groups.push({
      heading: 'Mi espacio',
      links: [
        {
          text: 'Mis Proyectos',
          link: myProjectsLink,
          icon: IconBulb,
        },
        {
          text: 'Mis Solicitudes',
          link: myRequestsLink,
          icon: IconSend,
        },
        { text: 'Proyectos Favoritos', link: favoritesLink, icon: IconFolderHeart },
      ],
    })
  }
  groups.push({
    heading: 'Explorar',
    links: [
      { text: 'Catálogo UTN', link: '/catalog', icon: IconBooks },
      { text: 'Proyectos', link: '/projects', icon: IconFolders },
      ...(currentUser ? [{ text: 'Usuarios', link: '/users', icon: IconUsers }] : []),
    ],
  })
  if (currentUser?.systemRole === UserSystemRole.ADMIN) {
    groups.push({
      heading: 'Catálogo',
      links: [
        { text: 'Instituciones', link: '/institutions', icon: IconSchool },
        { text: 'Regionales', link: '/facilities', icon: IconMapPin },
        { text: 'Departamentos', link: '/departments', icon: IconBuilding },
      ],
    })
  }
  groups.push({
    heading: 'Información',
    links: [
      { text: 'Sobre Nosotros', link: '/about', icon: IconTent },
      { text: 'Ayuda', link: '/help', icon: IconHelp },
    ],
  })
  return groups
}

// Query parameters that tell the project list's links apart. The others (search, sort) don't
const filterParams = ['requestState', 'isFavorite']

// The current URL's parameters (useSearchParams) or a link's
type Params = Pick<URLSearchParams, 'getAll'>

const sortedValues = (params: Params, name: string) => params.getAll(name).sort().join()

// A link is current when the path is its path or a page under it (a project's page marks
// "Proyectos") and the list filters are the same as the link's
export const isCurrentLink = (link: string, pathname: string, params: Params) => {
  const [path, query = ''] = link.split('?')
  if (pathname !== path && !pathname.startsWith(`${path}/`)) return false
  const linkParams = new URLSearchParams(query)
  return filterParams.every((name) => sortedValues(linkParams, name) === sortedValues(params, name))
}

export type ProjectsView = 'all' | 'mine' | 'requests' | 'favorites'

// The project list's view, recognized like the sidebar marks its links
export const projectsView = (params: Params): ProjectsView => {
  if (isCurrentLink(myProjectsLink, '/projects', params)) return 'mine'
  if (isCurrentLink(myRequestsLink, '/projects', params)) return 'requests'
  if (isCurrentLink(favoritesLink, '/projects', params)) return 'favorites'
  return 'all'
}
