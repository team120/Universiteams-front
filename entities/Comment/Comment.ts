export interface CommentAuthor {
  id: number
  firstName: string
  lastName: string
}

interface Comment {
  id: number
  body: string
  creationDate: string
  author: CommentAuthor
}

export default Comment
