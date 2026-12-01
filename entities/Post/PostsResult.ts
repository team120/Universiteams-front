import Post from './Post'

// A page of a project's posts, newest first, and the project's total
interface PostsResult {
  posts: Post[]
  postCount: number
}

export default PostsResult
