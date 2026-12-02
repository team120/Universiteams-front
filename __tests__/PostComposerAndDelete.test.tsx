import '@testing-library/jest-dom/extend-expect'
import { renderWithQueryClient, screen, userEvent, waitFor, within } from '../utils/tests'
import PostFeed from '@/components/Post/PostFeed'
import { Posts } from '@/services/posts'
import Post from '@/entities/Post/Post'
import { ProjectRole } from '@/entities/Enrollment/Enrollment'
import { notifications } from '@mantine/notifications'

jest.mock('@mantine/notifications', () => ({ notifications: { show: jest.fn() } }))
jest.mock('@/services/posts', () => ({
  ...jest.requireActual('@/services/posts'),
  Posts: { getPosts: jest.fn(), createPost: jest.fn(), deletePost: jest.fn() },
}))
const mockedPosts = Posts as jest.Mocked<typeof Posts>

const post = (id: number, authorId: number): Post => ({
  id,
  body: `Publicación ${id}`,
  creationDate: '2026-11-20T15:00:00.000Z',
  author: {
    id: authorId,
    firstName: 'A',
    lastName: `B${authorId}`,
    projectRole: ProjectRole.Member,
  },
  commentCount: 0,
})

beforeEach(() => {
  jest.resetAllMocks()
  mockedPosts.getPosts.mockResolvedValue({ posts: [post(2, 2), post(1, 1)], postCount: 2 })
})

describe('Post composer', () => {
  it('AC1: should show the form to a member', async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)

    const textarea = screen.getByLabelText('Nueva publicación')
    expect(textarea).toHaveAttribute(
      'placeholder',
      'Comparte un avance, una idea o una pregunta con el equipo'
    )
    expect(screen.getByTestId('post-composer-counter')).toHaveTextContent('0 / 5000')
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeInTheDocument()
    await screen.findAllByTestId('post-card')
  })

  it('AC2: should disable Publicar for blank text, limit it to 5000 and count it', async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const button = screen.getByRole('button', { name: 'Publicar' })
    expect(button).toBeDisabled()

    await userEvent.type(screen.getByLabelText('Nueva publicación'), '   ')
    expect(button).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Nueva publicación'), 'hola')
    expect(button).toBeEnabled()
    expect(screen.getByTestId('post-composer-counter')).toHaveTextContent('7 / 5000')
    expect(screen.getByLabelText('Nueva publicación')).toHaveAttribute('maxlength', '5000')
    await screen.findAllByTestId('post-card')
  })

  it('AC3: should publish, empty the text area, notify and reload the feed', async () => {
    mockedPosts.createPost.mockResolvedValue(post(3, 1))
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    await screen.findAllByTestId('post-card')

    await userEvent.type(screen.getByLabelText('Nueva publicación'), 'Uno{enter}Dos')
    mockedPosts.getPosts.mockResolvedValue({
      posts: [post(3, 1), post(2, 2), post(1, 1)],
      postCount: 3,
    })
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))

    await waitFor(() => expect(mockedPosts.createPost).toHaveBeenCalledWith(1, 'Uno\nDos'))
    expect(await screen.findAllByTestId('post-card')).toHaveLength(3)
    expect(screen.getByLabelText('Nueva publicación')).toHaveValue('')
    expect(notifications.show).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Publicación creada' })
    )
  })

  it.each([
    [
      'the API message',
      { response: { data: { message: 'Solo miembros' } }, isAxiosError: true },
      'Solo miembros',
    ],
    ['a fallback', new Error('x'), 'No pudimos publicar. Intenta de nuevo.'],
  ])('AC4: should keep the text and show %s on failure', async (_n, error, message) => {
    mockedPosts.createPost.mockRejectedValue(error)
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)

    await userEvent.type(screen.getByLabelText('Nueva publicación'), 'texto')
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))

    await waitFor(() =>
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({ message, color: 'red' })
      )
    )
    expect(screen.getByLabelText('Nueva publicación')).toHaveValue('texto')
    await screen.findAllByTestId('post-card')
  })

  it.each(['non-member', 'visitor'] as const)(
    'AC5: should show no form to a %s',
    async (viewer) => {
      renderWithQueryClient(<PostFeed projectId={1} viewer={viewer} />)

      await screen.findAllByTestId('post-card')
      expect(screen.queryByTestId('post-composer')).toBeNull()
    }
  )
})

describe('Post delete', () => {
  it("AC6: should show the trash button only on the member's own posts", async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)

    const cards = await screen.findAllByTestId('post-card')
    expect(within(cards[0]).queryByRole('button', { name: 'Eliminar publicación' })).toBeNull()
    expect(
      within(cards[1]).getByRole('button', { name: 'Eliminar publicación' })
    ).toBeInTheDocument()
  })

  it('AC7: should show it on every post to the leader or an admin', async () => {
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={2} canModerate />)

    await screen.findAllByTestId('post-card')
    expect(screen.getAllByTestId('post-card-delete')).toHaveLength(2)
  })

  it('AC8: should ask first; Cancelar changes nothing and Eliminar deletes', async () => {
    mockedPosts.deletePost.mockResolvedValue()
    renderWithQueryClient(<PostFeed projectId={1} viewer="member" currentUserId={1} />)
    const cards = await screen.findAllByTestId('post-card')

    await userEvent.click(within(cards[1]).getByRole('button', { name: 'Eliminar publicación' }))
    expect(
      await screen.findByText('¿Eliminar esta publicación? También se eliminarán sus comentarios.')
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(mockedPosts.deletePost).not.toHaveBeenCalled()

    await userEvent.click(within(cards[1]).getByRole('button', { name: 'Eliminar publicación' }))
    mockedPosts.getPosts.mockResolvedValue({ posts: [post(2, 2)], postCount: 1 })
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(mockedPosts.deletePost).toHaveBeenCalledWith(1, 1))
    await waitFor(() => expect(screen.getAllByTestId('post-card')).toHaveLength(1))
    expect(notifications.show).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Publicación eliminada' })
    )
  })
})
