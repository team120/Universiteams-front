import '@testing-library/jest-dom/extend-expect'
import { act, render, screen } from '../utils/tests'
import ProjectCreateUpdate from '@/components/Project/ProjectCreateUpdate'
import ProjectDetails from '@/components/Project/ProjectDetails'
import UserDetails from '@/components/User/UserDetails'
import ProjectDetailsPage from 'src/app/projects/[id]/page'
import ProjectEditPage from 'src/app/projects/[id]/edit/page'
import ProjectLoading from 'src/app/projects/[id]/loading'
import UserDetailsPage from 'src/app/users/[id]/page'

jest.mock('@/components/Project/ProjectDetails', () => jest.fn(() => null))
jest.mock('@/components/Project/ProjectCreateUpdate', () => jest.fn(() => null))
jest.mock('@/components/User/UserDetails', () => jest.fn(() => null))

// Query keys built from the id must match keys built from API ids, which are numbers.
// Since Next 15, route params reach the page as a Promise; act() waits until it resolves.
describe('Detail pages', () => {
  it('should pass the project id from the route as a number', async () => {
    await act(async () => {
      render(<ProjectDetailsPage params={Promise.resolve({ id: '5' })} />)
    })

    expect(ProjectDetails).toHaveBeenCalledWith({ id: 5 }, undefined)
  })

  it('should pass the project id to the edit form as a number', async () => {
    await act(async () => {
      render(<ProjectEditPage params={Promise.resolve({ id: '5' })} />)
    })

    expect(ProjectCreateUpdate).toHaveBeenCalledWith({ id: 5 }, undefined)
  })

  it('should pass the user id from the route as a number', async () => {
    await act(async () => {
      render(<UserDetailsPage params={Promise.resolve({ id: '8' })} />)
    })

    expect(UserDetails).toHaveBeenCalledWith({ id: 8 }, undefined)
  })

  // Next.js shows a segment's loading.tsx while it fetches the page, before ProjectDetails mounts
  it('should show the project skeleton while the project page itself loads', () => {
    render(<ProjectLoading />)

    expect(screen.getByTestId('project-detail-skeleton')).toBeInTheDocument()
  })
})
