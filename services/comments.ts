import axios from 'axios'
import Env from 'utils/config/Env'

import Comment from '@/entities/Comment/Comment'
import CommentsResult from '@/entities/Comment/CommentsResult'

const prefix = `${Env.backendAPI}/projects`

export const Comments = {
  // Every project is public, so anyone can read the comments on its posts
  async getComments(projectId: number, postId: number): Promise<CommentsResult> {
    const result = await axios.get<CommentsResult>(
      `${prefix}/${projectId}/posts/${postId}/comments`
    )
    return result.data
  },

  async createComment(projectId: number, postId: number, body: string): Promise<Comment> {
    const result = await axios.post<Comment>(`${prefix}/${projectId}/posts/${postId}/comments`, {
      body,
    })
    return result.data
  },

  async deleteComment(projectId: number, postId: number, commentId: number): Promise<void> {
    await axios.delete(`${prefix}/${projectId}/posts/${postId}/comments/${commentId}`)
  },
}

// The API's limit for a comment's text
export const CommentBodyMaxLength = 2000

export const CommentsQueryKey = 'comments'
