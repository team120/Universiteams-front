import axios from 'axios'
import { Posts } from '@/services/posts'

jest.mock('axios')
const mockedAxios = axios as jest.Mocked<typeof axios>

describe('Posts routes', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  it("should list a page of the project's posts", async () => {
    mockedAxios.get.mockResolvedValue({ data: { posts: [], postCount: 0 } })

    const result = await Posts.getPosts(1, 10)

    expect(mockedAxios.get).toHaveBeenCalledWith(
      expect.stringMatching(/\/projects\/1\/posts\?offset=10&limit=10$/)
    )
    expect(result).toEqual({ posts: [], postCount: 0 })
  })
})
