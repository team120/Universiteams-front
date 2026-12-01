import { ProjectRole } from '@/entities/Enrollment/Enrollment'

export interface PostAuthor {
  id: number
  firstName: string
  lastName: string
  // null when the author is no longer a member of the project
  projectRole: ProjectRole | null
}

interface Post {
  id: number
  body: string
  creationDate: string
  author: PostAuthor
  commentCount: number
}

export default Post
