import '@testing-library/jest-dom/extend-expect'
import { act, renderWithQueryClient, screen, userEvent, waitFor, within } from '../utils/tests'
import { focusManager } from '@tanstack/react-query'
import PostFeed from '@/components/Post/PostFeed'
import { Posts } from '@/services/posts'
import { Comments } from '@/services/comments'
import Post from '@/entities/Post/Post'
import Comment from '@/entities/Comment/Comment'
import { ProjectRole } from '@/entities/Enrollment/Enrollment'
import { notifications } from '@mantine/notifications'

jest.mock('@mantine/notifications', () => ({ notifications: { show: jest.fn() } }))
const mockUseMediaQuery = jest.fn()
jest.mock('@mantine/hooks', () => ({
  ...jest.requireActual('@mantine/hooks'),
  useMediaQuery: (...args: unknown[]) => mockUseMediaQuery(...(args as [])),
}))
jest.mock('@/services/posts', () => ({
  ...jest.requireActual('@/services/posts'),
  Posts: { getPosts: jest.fn(), createPost: jest.fn(), deletePost: jest.fn() },
}))
jest.mock('@/services/comments', () => ({
  ...jest.requireActual('@/services/comments'),
  Comments: { getComments: jest.fn(), createComment: jest.fn(), deleteComment: jest.fn() },
}))
const mockedPosts = Posts as jest.Mocked<typeof Posts>
const mockedComments = Comments as jest.Mocked<typeof Comments>

// Relative to now, so the shown dates are the same whichever day the tests run
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const post = (id: number, commentCount: number): Post => ({
  id,
  body: `Publicación ${id}`,
  creationDate: minutesAgo(5),
  author: { id: 2, firstName: 'Camila', lastName: 'Villa', projectRole: ProjectRole.Leader },
  commentCount,
})

const threeHoursAgo = minutesAgo(180)

const comment = (id: number, authorId: number, body = `Comentario ${id}`): Comment => ({
  id,
  body,
  creationDate: threeHoursAgo,
  author: { id: authorId, firstName: 'Nombre', lastName: `Apellido${authorId}` },
})

// Post 2 has two comments (one by user1, one by user3); post 1 has one
const twoComments = [comment(1, 1, 'Primera línea\nSegunda línea'), comment(2, 3)]

// What the app does when the window gets the focus back: refetch the queries on screen
const refocusWindow = () =>
  act(() => {
    focusManager.setFocused(false)
    focusManager.setFocused(true)
  })

afterEach(() => focusManager.setFocused(undefined))

// Settles a request and lets the query cache publish what it does with the result
const settle = (resolve: () => void) =>
  act(async () => {
    resolve()
    await new Promise((done) => setTimeout(done, 20))
  })

beforeEach(() => {
  jest.resetAllMocks()
  mockUseMediaQuery.mockReturnValue(false)
  mockedPosts.getPosts.mockResolvedValue({ posts: [post(2, 2), post(1, 1)], postCount: 2 })
  mockedComments.getComments.mockResolvedValue({ comments: twoComments })
})

const openComments = async () => {
  const cards = await screen.findAllByTestId('post-card')
  await userEvent.click(within(cards[0]).getByRole('button', { name: '2 comentarios' }))
  await within(cards[0]).findAllByTestId('comment-item')
  return cards[0]
}

describe('Post comments', () => {
  it('AC1: should show the comment count as a button', async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)

    const cards = await screen.findAllByTestId('post-card')
    const toggle = within(cards[0]).getByTestId('post-card-comment-count')
    expect(toggle.tagName).toBe('BUTTON')
    expect(toggle).toHaveTextContent('2 comentarios')
    expect(within(cards[1]).getByRole('button', { name: '1 comentario' })).toHaveAttribute(
      'data-testid',
      'post-card-comment-count'
    )
  })

  it('AC1: should offer "Comentar" to a member on a post without comments', async () => {
    mockedPosts.getPosts.mockResolvedValue({ posts: [post(1, 0)], postCount: 1 })
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)

    const card = await screen.findByTestId('post-card')
    expect(within(card).getByTestId('post-card-comment-count')).toHaveTextContent('Comentar')
    expect(within(card).getByRole('button', { name: 'Comentar' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )
  })

  it.each(['non-member', 'visitor'] as const)(
    'AC1: should show "Sin comentarios", not a button, to a %s',
    async (viewer) => {
      mockedPosts.getPosts.mockResolvedValue({ posts: [post(1, 0)], postCount: 1 })
      renderWithQueryClient(<PostFeed projectId={1} viewer={viewer} />)

      const card = await screen.findByTestId('post-card')
      const count = within(card).getByTestId('post-card-comment-count')
      expect(count).toHaveTextContent('Sin comentarios')
      expect(count.tagName).not.toBe('BUTTON')
      expect(within(card).queryByRole('button', { name: /coment/i })).toBeNull()
    }
  )

  it('AC2: should open the comments oldest first with author, date and text, and close them', async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)
    const cards = await screen.findAllByTestId('post-card')
    const toggle = within(cards[0]).getByRole('button', { name: '2 comentarios' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(toggle)

    const items = await within(cards[0]).findAllByTestId('comment-item')
    expect(mockedComments.getComments).toHaveBeenCalledWith(1, 2)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(within(cards[0]).getByTestId('comment-list')).toBeInTheDocument()
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByTestId('comment-item-author')).toHaveTextContent(
      'Nombre Apellido1'
    )
    const date = within(items[0]).getByTestId('comment-item-date')
    expect(date).toHaveTextContent('3 h')
    expect(date.tagName).toBe('TIME')
    expect(date).toHaveAttribute('dateTime', threeHoursAgo)
    expect(date.getAttribute('title')).toMatch(/^\d{1,2} de [a-z]+ de \d{4}, \d{2}:\d{2}$/)
    expect(within(items[0]).getByTestId('comment-item-body').textContent).toBe(
      'Primera línea\nSegunda línea'
    )
    expect(within(items[1]).getByTestId('comment-item-body')).toHaveTextContent('Comentario 2')

    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await waitFor(() => expect(within(cards[0]).queryByTestId('comment-list')).toBeNull())
  })

  it('AC3: should show the comment field to a member', async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()

    const form = within(card).getByTestId('comment-form')
    const field = within(form).getByRole('textbox', { name: 'Comentario' })
    expect(field).toHaveAttribute('placeholder', 'Escribe un comentario')
    expect(within(form).getByRole('button', { name: 'Comentar' })).toBeInTheDocument()
  })

  it.each(['non-member', 'visitor'] as const)(
    'AC3: should show no comment field to a %s',
    async (viewer) => {
      renderWithQueryClient(<PostFeed projectId={1} viewer={viewer} />)
      const card = await openComments()

      expect(within(card).queryByTestId('comment-form')).toBeNull()
      expect(within(card).queryByRole('textbox', { name: 'Comentario' })).toBeNull()
    }
  )

  it('AC4: should add the comment last, empty the field and raise the count', async () => {
    mockedComments.createComment.mockResolvedValue(comment(3, 1, 'Nuevo'))
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    const field = within(card).getByRole('textbox', { name: 'Comentario' })

    await userEvent.type(field, 'Nuevo')
    await userEvent.click(within(card).getByRole('button', { name: 'Comentar' }))

    await waitFor(() => expect(mockedComments.createComment).toHaveBeenCalledWith(1, 2, 'Nuevo'))
    await waitFor(() => expect(within(card).getAllByTestId('comment-item')).toHaveLength(3))
    const items = within(card).getAllByTestId('comment-item')
    expect(within(items[2]).getByTestId('comment-item-body')).toHaveTextContent('Nuevo')
    expect(field).toHaveValue('')
    expect(within(card).getByTestId('post-card-comment-count')).toHaveTextContent('3 comentarios')
  })

  it('AC4: should send the comment on Enter', async () => {
    mockedComments.createComment.mockResolvedValue(comment(3, 1, 'Con enter'))
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()

    await userEvent.type(
      within(card).getByRole('textbox', { name: 'Comentario' }),
      'Con enter{enter}'
    )

    await waitFor(() =>
      expect(mockedComments.createComment).toHaveBeenCalledWith(1, 2, 'Con enter')
    )
    await waitFor(() => expect(within(card).getAllByTestId('comment-item')).toHaveLength(3))
  })

  it('AC4: should not send a blank comment, and limit it to 2000 characters', async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    const field = within(card).getByRole('textbox', { name: 'Comentario' })
    const button = within(card).getByRole('button', { name: 'Comentar' })

    expect(button).toBeDisabled()
    await userEvent.type(field, '   {enter}')
    expect(button).toBeDisabled()
    expect(mockedComments.createComment).not.toHaveBeenCalled()
    expect(field).toHaveAttribute('maxlength', '2000')
  })

  it.each([
    [
      'the API message',
      { response: { data: { message: 'No autorizado' } }, isAxiosError: true },
      'No autorizado',
    ],
    ['a fallback', new Error('x'), 'No pudimos comentar. Intenta de nuevo.'],
  ])('AC5: should keep the text and show %s on failure', async (_n, error, message) => {
    mockedComments.createComment.mockRejectedValue(error)
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    const field = within(card).getByRole('textbox', { name: 'Comentario' })

    await userEvent.type(field, 'texto')
    await userEvent.click(within(card).getByRole('button', { name: 'Comentar' }))

    await waitFor(() =>
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({ message, color: 'red' })
      )
    )
    expect(field).toHaveValue('texto')
    expect(within(card).getAllByTestId('comment-item')).toHaveLength(2)
  })

  it('AC4: should keep text typed while the comment was being sent', async () => {
    let resolveCreate: (created: Comment) => void = () => {}
    mockedComments.createComment.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve
      })
    )
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    const field = within(card).getByRole('textbox', { name: 'Comentario' })

    await userEvent.type(field, 'Primero{enter}')
    await waitFor(() => expect(mockedComments.createComment).toHaveBeenCalledWith(1, 2, 'Primero'))
    await userEvent.clear(field)
    await userEvent.type(field, 'Segundo')
    resolveCreate(comment(3, 1, 'Primero'))

    await waitFor(() => expect(within(card).getAllByTestId('comment-item')).toHaveLength(3))
    expect(field).toHaveValue('Segundo')
  })

  it('AC4: should add a line on Enter on a touch screen, and send with the button', async () => {
    mockUseMediaQuery.mockImplementation((query: string) => query === '(pointer: coarse)')
    mockedComments.createComment.mockResolvedValue(comment(3, 1, 'Uno\nDos'))
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    const field = within(card).getByRole('textbox', { name: 'Comentario' })

    await userEvent.type(field, 'Uno{enter}Dos')
    expect(mockedComments.createComment).not.toHaveBeenCalled()
    expect(field).toHaveValue('Uno\nDos')
    await userEvent.click(within(card).getByRole('button', { name: 'Comentar' }))

    await waitFor(() => expect(mockedComments.createComment).toHaveBeenCalledWith(1, 2, 'Uno\nDos'))
  })

  it('AC4: should keep the new comment when a refetch in flight brings the old list', async () => {
    mockedComments.createComment.mockResolvedValue(comment(3, 1, 'Nuevo'))
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    let resolveRefetch: (result: { comments: Comment[] }) => void = () => {}
    mockedComments.getComments.mockReturnValue(
      new Promise((resolve) => {
        resolveRefetch = resolve
      })
    )
    refocusWindow()
    await waitFor(() => expect(mockedComments.getComments).toHaveBeenCalledTimes(2))

    await userEvent.type(within(card).getByRole('textbox', { name: 'Comentario' }), 'Nuevo{enter}')
    await waitFor(() => expect(within(card).getAllByTestId('comment-item')).toHaveLength(3))
    await settle(() => resolveRefetch({ comments: twoComments }))

    expect(within(card).getAllByTestId('comment-item')).toHaveLength(3)
    expect(within(card).getByTestId('post-card-comment-count')).toHaveTextContent('3 comentarios')
  })

  it('AC4: should show the new comment once when a finished refetch already brought it', async () => {
    let resolveCreate: (created: Comment) => void = () => {}
    mockedComments.createComment.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve
      })
    )
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()

    await userEvent.type(within(card).getByRole('textbox', { name: 'Comentario' }), 'Nuevo{enter}')
    await waitFor(() => expect(mockedComments.createComment).toHaveBeenCalled())
    mockedComments.getComments.mockResolvedValue({
      comments: [...twoComments, comment(3, 1, 'Nuevo')],
    })
    refocusWindow()
    await waitFor(() => expect(within(card).getAllByTestId('comment-item')).toHaveLength(3))
    await settle(() => resolveCreate(comment(3, 1, 'Nuevo')))

    expect(within(card).getAllByTestId('comment-item')).toHaveLength(3)
    expect(within(card).getByTestId('post-card-comment-count')).toHaveTextContent('3 comentarios')
  })

  it("AC4: should keep the post's new count after the comments close", async () => {
    mockedComments.createComment.mockResolvedValue(comment(3, 1, 'Nuevo'))
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()

    await userEvent.type(within(card).getByRole('textbox', { name: 'Comentario' }), 'Nuevo{enter}')
    await waitFor(() => expect(within(card).getAllByTestId('comment-item')).toHaveLength(3))
    await userEvent.click(within(card).getByRole('button', { name: '3 comentarios' }))

    expect(within(card).getByTestId('post-card-comment-count')).toHaveTextContent('3 comentarios')
  })

  it('AC1: should show the count from a reloaded feed once the comments close', async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)
    const card = await openComments()
    await userEvent.click(within(card).getByRole('button', { name: '2 comentarios' }))
    mockedPosts.getPosts.mockResolvedValue({ posts: [post(2, 5), post(1, 1)], postCount: 2 })

    refocusWindow()

    await waitFor(() =>
      expect(within(card).getByTestId('post-card-comment-count')).toHaveTextContent('5 comentarios')
    )
  })

  it('AC5: should reload the feed when the post is gone', async () => {
    mockedComments.createComment.mockRejectedValue({
      isAxiosError: true,
      response: { status: 404, data: { message: 'Publicación no encontrada' } },
    })
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    mockedPosts.getPosts.mockResolvedValue({ posts: [post(1, 1)], postCount: 1 })

    await userEvent.type(within(card).getByRole('textbox', { name: 'Comentario' }), 'Hola{enter}')

    await waitFor(() => expect(screen.getAllByTestId('post-card')).toHaveLength(1))
    expect(screen.queryByText('Publicación 2')).toBeNull()
    expect(notifications.show).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Publicación no encontrada', color: 'red' })
    )
  })

  it("AC6: should show the delete button only on the member's own comments", async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()

    const items = within(card).getAllByTestId('comment-item')
    expect(within(items[0]).getByRole('button', { name: 'Eliminar comentario' })).toHaveAttribute(
      'data-testid',
      'comment-item-delete'
    )
    expect(within(items[1]).queryByRole('button', { name: 'Eliminar comentario' })).toBeNull()
  })

  it('AC6: should show it on every comment to the leader or an admin', async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={2} canModerate />)
    const card = await openComments()

    expect(within(card).getAllByTestId('comment-item-delete')).toHaveLength(2)
  })

  it.each(['non-member', 'visitor'] as const)(
    'AC6: should show no delete button to a %s',
    async (viewer) => {
      renderWithQueryClient(<PostFeed projectId={1} viewer={viewer} />)
      const card = await openComments()

      expect(within(card).queryByTestId('comment-item-delete')).toBeNull()
    }
  )

  it('AC6: should ask first; Cancelar changes nothing and Eliminar deletes and lowers the count', async () => {
    mockedComments.deleteComment.mockResolvedValue()
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    const items = within(card).getAllByTestId('comment-item')

    await userEvent.click(within(items[0]).getByRole('button', { name: 'Eliminar comentario' }))
    expect(await screen.findByText('¿Eliminar este comentario?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(mockedComments.deleteComment).not.toHaveBeenCalled()

    await userEvent.click(within(items[0]).getByRole('button', { name: 'Eliminar comentario' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(mockedComments.deleteComment).toHaveBeenCalledWith(1, 2, 1))
    await waitFor(() => expect(within(card).getAllByTestId('comment-item')).toHaveLength(1))
    expect(within(card).getByTestId('post-card-comment-count')).toHaveTextContent('1 comentario')
  })

  it('AC6: should drop a comment that is already gone when deleting it', async () => {
    mockedComments.deleteComment.mockRejectedValue({
      isAxiosError: true,
      response: { status: 404, data: { message: 'Comentario no encontrado' } },
    })
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    mockedComments.getComments.mockResolvedValue({ comments: [twoComments[1]] })

    const items = within(card).getAllByTestId('comment-item')
    await userEvent.click(within(items[0]).getByRole('button', { name: 'Eliminar comentario' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(within(card).getAllByTestId('comment-item')).toHaveLength(1))
    expect(notifications.show).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Comentario no encontrado', color: 'red' })
    )
    expect(within(card).getByTestId('post-card-comment-count')).toHaveTextContent('1 comentario')
    await waitFor(() => expect(mockedComments.getComments).toHaveBeenCalledTimes(2))
  })

  it('AC6: should reload the feed when deleting a comment of a post that is gone', async () => {
    mockedComments.deleteComment.mockRejectedValue({
      isAxiosError: true,
      response: { status: 404, data: { message: 'Publicación no encontrada' } },
    })
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    mockedComments.getComments.mockRejectedValue(new Error('Not found'))
    mockedPosts.getPosts.mockResolvedValue({ posts: [post(1, 1)], postCount: 1 })

    const items = within(card).getAllByTestId('comment-item')
    await userEvent.click(within(items[0]).getByRole('button', { name: 'Eliminar comentario' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(screen.getAllByTestId('post-card')).toHaveLength(1))
    expect(screen.queryByText('Publicación 2')).toBeNull()
  })

  it('AC6: should keep a deleted comment out when a refetch in flight brings the old list', async () => {
    mockedComments.deleteComment.mockResolvedValue()
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const card = await openComments()
    let resolveRefetch: (result: { comments: Comment[] }) => void = () => {}
    mockedComments.getComments.mockReturnValue(
      new Promise((resolve) => {
        resolveRefetch = resolve
      })
    )
    refocusWindow()
    await waitFor(() => expect(mockedComments.getComments).toHaveBeenCalledTimes(2))

    const items = within(card).getAllByTestId('comment-item')
    await userEvent.click(within(items[0]).getByRole('button', { name: 'Eliminar comentario' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(within(card).getAllByTestId('comment-item')).toHaveLength(1))
    await settle(() => resolveRefetch({ comments: twoComments }))

    expect(within(card).getAllByTestId('comment-item')).toHaveLength(1)
  })

  it('AC7: should show a loader while the comments load', async () => {
    mockedComments.getComments.mockReturnValue(new Promise(() => {}))
    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)
    const cards = await screen.findAllByTestId('post-card')

    await userEvent.click(within(cards[0]).getByRole('button', { name: '2 comentarios' }))

    expect(await within(cards[0]).findByTestId('comment-list-loading')).toBeInTheDocument()
    expect(within(cards[0]).queryByTestId('comment-list')).toBeNull()
  })

  it('AC7: should offer a retry when the comments fail to load', async () => {
    mockedComments.getComments.mockRejectedValueOnce(new Error('Network Error'))
    renderWithQueryClient(<PostFeed projectId={1} viewer="visitor" />)
    const cards = await screen.findAllByTestId('post-card')

    await userEvent.click(within(cards[0]).getByRole('button', { name: '2 comentarios' }))

    expect(
      await within(cards[0]).findByText('No pudimos cargar los comentarios.')
    ).toBeInTheDocument()
    await userEvent.click(within(cards[0]).getByRole('button', { name: 'Reintentar' }))

    expect(await within(cards[0]).findAllByTestId('comment-item')).toHaveLength(2)
    expect(within(cards[0]).queryByText('No pudimos cargar los comentarios.')).toBeNull()
  })

  it('AC7: should show no comment field until the comments load', async () => {
    mockedComments.getComments.mockReturnValue(new Promise(() => {}))
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const cards = await screen.findAllByTestId('post-card')

    await userEvent.click(within(cards[0]).getByRole('button', { name: '2 comentarios' }))

    expect(await within(cards[0]).findByTestId('comment-list-loading')).toBeInTheDocument()
    expect(within(cards[0]).queryByTestId('comment-form')).toBeNull()
  })

  it('AC7: should show no comment field when the comments fail to load, and keep the count', async () => {
    mockedComments.getComments.mockRejectedValueOnce(new Error('Network Error'))
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const cards = await screen.findAllByTestId('post-card')

    await userEvent.click(within(cards[0]).getByRole('button', { name: '2 comentarios' }))

    expect(
      await within(cards[0]).findByText('No pudimos cargar los comentarios.')
    ).toBeInTheDocument()
    expect(within(cards[0]).queryByTestId('comment-form')).toBeNull()
    expect(within(cards[0]).getByTestId('post-card-comment-count')).toHaveTextContent(
      '2 comentarios'
    )
  })
})
