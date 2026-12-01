import axios from 'axios'
import Env from 'utils/config/Env'

import PostsResult from '@/entities/Post/PostsResult'

const prefix = `${Env.backendAPI}/projects`

// The API's default page size
export const PostsPageSize = 10

export const Posts = {
  // Every project is public, so anyone can read its posts
  async getPosts(projectId: number, offset = 0, limit = PostsPageSize): Promise<PostsResult> {
    const result = await axios.get<PostsResult>(
      `${prefix}/${projectId}/posts?offset=${offset}&limit=${limit}`
    )
    return result.data
  },
}

export const PostsQueryKey = 'posts'
