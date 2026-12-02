import axios from 'axios'
import Env from 'utils/config/Env'

import Post from '@/entities/Post/Post'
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

  async createPost(projectId: number, body: string): Promise<Post> {
    const result = await axios.post<Post>(`${prefix}/${projectId}/posts`, { body })
    return result.data
  },

  async deletePost(projectId: number, postId: number): Promise<void> {
    await axios.delete(`${prefix}/${projectId}/posts/${postId}`)
  },
}

// The API's limit for a post's text
export const PostBodyMaxLength = 5000

export const PostsQueryKey = 'posts'
