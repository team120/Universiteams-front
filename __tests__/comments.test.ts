import axios from 'axios'
import { Comments } from '@/services/comments'

jest.mock('axios')
const mockedAxios = axios as jest.Mocked<typeof axios>

describe('Comments routes', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  it("should list a post's comments", async () => {
    mockedAxios.get.mockResolvedValue({ data: { comments: [] } })

    const result = await Comments.getComments(1, 5)

    expect(mockedAxios.get).toHaveBeenCalledWith(
      expect.stringMatching(/\/projects\/1\/posts\/5\/comments$/)
    )
    expect(result).toEqual({ comments: [] })
  })

  it('should create a comment on a post', async () => {
    mockedAxios.post.mockResolvedValue({ data: { id: 9 } })

    const result = await Comments.createComment(1, 5, 'Hola')

    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringMatching(/\/projects\/1\/posts\/5\/comments$/),
      { body: 'Hola' }
    )
    expect(result).toEqual({ id: 9 })
  })

  it('should delete a comment', async () => {
    mockedAxios.delete.mockResolvedValue({})

    await Comments.deleteComment(1, 5, 9)

    expect(mockedAxios.delete).toHaveBeenCalledWith(
      expect.stringMatching(/\/projects\/1\/posts\/5\/comments\/9$/)
    )
  })
})
