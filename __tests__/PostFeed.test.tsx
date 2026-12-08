import '@testing-library/jest-dom/extend-expect'
import { renderWithQueryClient, screen, userEvent, waitFor, within } from '../utils/tests'
import PostFeed from '@/components/Post/PostFeed'
import { Posts } from '@/services/posts'
import Post from '@/entities/Post/Post'
import { ProjectRole } from '@/entities/Enrollment/Enrollment'

jest.mock('@/services/posts', () => ({
  ...jest.requireActual('@/services/posts'),
  Posts: { getPosts: jest.fn() },
}))
const mockedPosts = Posts as jest.Mocked<typeof Posts>

// Relative to now, so the shown dates are the same whichever day the tests run
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const fiveMinutesAgo = minutesAgo(5)

const post = (id: number, overrides: Partial<Post> = {}): Post => ({
  id,
  body: `Publicación ${id}`,
  creationDate: fiveMinutesAgo,
  author: { id: 1, firstName: 'Juan', lastName: 'Rizzo', projectRole: ProjectRole.Member },
  commentCount: 0,
  ...overrides,
})

// The API returns the posts newest first, a page at a time
const mockPosts = (count: number) => {
  const all = Array.from({ length: count }, (_, index) => post(count - index))
  mockedPosts.getPosts.mockImplementation(async (_projectId, offset = 0, limit = 10) => ({
    posts: all.slice(offset, offset + limit),
    postCount: count,
  }))
}

beforeEach(() => {
  jest.resetAllMocks()
})

describe('PostFeed', () => {
  it('AC5: should show the newest posts with their author, leader badge, date and text', async () => {
    mockedPosts.getPosts.mockResolvedValue({
      posts: [
        post(2, {
          body: 'Primera línea\nSegunda línea',
          author: {
            id: 2,
            firstName: 'Camila',
            lastName: 'Villa',
            projectRole: ProjectRole.Leader,
          },
          commentCount: 3,
        }),
        post(1, { commentCount: 1 }),
      ],
      postCount: 2,
    })

    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    expect(screen.getByRole('heading', { level: 2, name: 'Publicaciones' })).toBeInTheDocument()
    const cards = await screen.findAllByTestId('post-card')
    expect(cards).toHaveLength(2)
    expect(mockedPosts.getPosts).toHaveBeenCalledWith(1, 0, 10)

    const leaderAuthor = within(cards[0]).getByTestId('post-card-author')
    expect(leaderAuthor).toHaveTextContent('Camila Villa')
    expect(within(leaderAuthor).getByRole('link', { name: 'Camila Villa' })).toHaveAttribute(
      'href',
      '/users/2'
    )
    expect(within(cards[0]).getByText('Líder')).toBeInTheDocument()
    const date = within(cards[0]).getByTestId('post-card-date')
    expect(date).toHaveTextContent('5 min')
    expect(date.tagName).toBe('TIME')
    expect(date).toHaveAttribute('dateTime', fiveMinutesAgo)
    expect(date.getAttribute('title')).toMatch(/^\d{1,2} de [a-z]+ de \d{4}, \d{2}:\d{2}$/)
    expect(within(cards[0]).getByTestId('post-card-body').textContent).toBe(
      'Primera línea\nSegunda línea'
    )
    expect(within(cards[0]).getByTestId('post-card-comment-count')).toHaveTextContent(
      '3 comentarios'
    )

    expect(within(cards[1]).getByRole('link', { name: 'Juan Rizzo' })).toHaveAttribute(
      'href',
      '/users/1'
    )
    expect(within(cards[1]).queryByText('Líder')).toBeNull()
    expect(within(cards[1]).getByTestId('post-card-comment-count')).toHaveTextContent(
      '1 comentario'
    )
  })

  it('AC5: should show "Sin comentarios" when a post has no comments', async () => {
    mockPosts(1)

    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    const card = await screen.findByTestId('post-card')
    expect(within(card).getByTestId('post-card-comment-count')).toHaveTextContent('Sin comentarios')
  })

  it('AC6: should add the next 10 posts on "Ver más publicaciones", until all are shown', async () => {
    mockPosts(12)

    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    expect(await screen.findAllByTestId('post-card')).toHaveLength(10)
    await userEvent.click(screen.getByRole('button', { name: 'Ver más publicaciones' }))

    await waitFor(() => expect(screen.getAllByTestId('post-card')).toHaveLength(12))
    expect(mockedPosts.getPosts).toHaveBeenLastCalledWith(1, 10, 10)
    expect(screen.getAllByTestId('post-card-body')[11]).toHaveTextContent('Publicación 1')
    expect(screen.queryByRole('button', { name: 'Ver más publicaciones' })).toBeNull()
  })

  it('AC6: should not offer more posts when they all fit in the first page', async () => {
    mockPosts(10)

    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    expect(await screen.findAllByTestId('post-card')).toHaveLength(10)
    expect(screen.queryByRole('button', { name: 'Ver más publicaciones' })).toBeNull()
  })

  it.each([
    ['member', 'Cuéntale al equipo en qué estás trabajando.'],
    ['non-member', 'Cuando los miembros publiquen, lo verás aquí.'],
    ['visitor', 'Cuando los miembros publiquen, lo verás aquí.'],
  ] as const)('AC7: should tell a %s that there are no posts yet', async (viewer, hint) => {
    mockPosts(0)

    renderWithQueryClient(<PostFeed projectId={1} viewer={viewer} />)

    const empty = await screen.findByTestId('post-list-empty')
    expect(empty).toHaveTextContent('Todavía no hay publicaciones')
    expect(empty).toHaveTextContent(hint)
    expect(screen.queryByTestId('post-card')).toBeNull()
  })

  it('AC8: should tell a non-member that only members post, with the request to join', async () => {
    mockPosts(1)
    const onRequestToJoin = jest.fn()

    renderWithQueryClient(
      <PostFeed projectId={1} viewer="non-member" onRequestToJoin={onRequestToJoin} />
    )

    // The design system's info alert, as a note: it's no news to announce
    const notice = screen.getByRole('note')
    expect(notice).toHaveTextContent('Solo los miembros pueden publicar y comentar.')
    await userEvent.click(within(notice).getByRole('button', { name: 'Solicitar inscripción' }))
    expect(onRequestToJoin).toHaveBeenCalled()
    expect(screen.queryByText(/Inicia sesión para unirte/)).toBeNull()
  })

  it('AC8: should not offer the request to a non-member who already sent one', async () => {
    mockPosts(1)

    renderWithQueryClient(<PostFeed projectId={1} viewer="non-member" />)

    expect(screen.getByText('Solo los miembros pueden publicar y comentar.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Solicitar inscripción' })).toBeNull()
  })

  it('AC8: should ask a visitor to log in, with a link to the login page', async () => {
    mockPosts(1)

    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    const notice = screen.getByRole('note')
    expect(notice).toHaveTextContent('Inicia sesión para unirte a este proyecto y participar.')
    expect(within(notice).getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute(
      'href',
      '/account/login'
    )
    expect(screen.queryByText('Solo los miembros pueden publicar y comentar.')).toBeNull()
  })

  it.each([
    ['a member', 'member'],
    ['a viewer still loading', undefined],
  ] as const)('AC8: should show no notice to %s', async (_name, viewer) => {
    mockPosts(1)

    renderWithQueryClient(<PostFeed projectId={1} viewer={viewer} />)

    await screen.findByTestId('post-card')
    expect(screen.queryByText('Solo los miembros pueden publicar y comentar.')).toBeNull()
    expect(screen.queryByText(/Inicia sesión para unirte/)).toBeNull()
  })

  it('AC9: should show a skeleton of post cards while the posts load', async () => {
    mockedPosts.getPosts.mockReturnValue(new Promise(() => {}))

    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    expect(await screen.findByTestId('post-list-loading')).toBeInTheDocument()
    expect(screen.getAllByTestId('post-list-loading-card')).toHaveLength(3)
    expect(screen.queryByTestId('post-list-empty')).toBeNull()
    // The skeleton header is as high as a post header (36 px delete button): no jump when posts load
    expect(screen.getAllByTestId('post-list-loading-header')[0].getAttribute('style')).toContain(
      'min-height: calc(2.25rem * var(--mantine-scale))'
    )
  })

  it('AC9: should offer a retry when the posts fail to load', async () => {
    mockedPosts.getPosts.mockRejectedValueOnce(new Error('Network Error'))

    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    expect(await screen.findByText('No pudimos cargar las publicaciones.')).toBeInTheDocument()
    expect(screen.queryByTestId('post-list-empty')).toBeNull()

    mockPosts(1)
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByTestId('post-card')).toBeInTheDocument()
    expect(screen.queryByText('No pudimos cargar las publicaciones.')).toBeNull()
  })

  it('AC6: should show a post once when it moves into the next page', async () => {
    // A post written between the pages pushes post 3 from the first page into the second
    mockedPosts.getPosts
      .mockResolvedValueOnce({
        posts: Array.from({ length: 10 }, (_, index) => post(12 - index)),
        postCount: 12,
      })
      .mockResolvedValueOnce({ posts: [post(3), post(2), post(1)], postCount: 13 })

    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    expect(await screen.findAllByTestId('post-card')).toHaveLength(10)
    await userEvent.click(screen.getByRole('button', { name: 'Ver más publicaciones' }))

    await waitFor(() => expect(screen.getAllByTestId('post-card')).toHaveLength(12))
    expect(screen.getAllByText('Publicación 3')).toHaveLength(1)
  })

  it('AC9: should keep the loaded posts when only the next page fails', async () => {
    mockPosts(12)
    const firstPage = mockedPosts.getPosts.getMockImplementation()!
    mockedPosts.getPosts.mockImplementation(async (projectId, offset = 0, limit = 10) =>
      offset === 0
        ? firstPage(projectId, offset, limit)
        : Promise.reject(new Error('Network Error'))
    )

    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    expect(await screen.findAllByTestId('post-card')).toHaveLength(10)
    await userEvent.click(screen.getByRole('button', { name: 'Ver más publicaciones' }))

    expect(await screen.findByText('No pudimos cargar más publicaciones.')).toBeInTheDocument()
    expect(screen.queryByText('No pudimos cargar las publicaciones.')).toBeNull()
    expect(screen.getAllByTestId('post-card')).toHaveLength(10)
    expect(screen.queryByRole('button', { name: 'Ver más publicaciones' })).toBeNull()

    mockedPosts.getPosts.mockImplementation(firstPage)
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    await waitFor(() => expect(screen.getAllByTestId('post-card')).toHaveLength(12))
    expect(mockedPosts.getPosts).toHaveBeenLastCalledWith(1, 10, 10)
    expect(screen.queryByText('No pudimos cargar más publicaciones.')).toBeNull()
  })
})
