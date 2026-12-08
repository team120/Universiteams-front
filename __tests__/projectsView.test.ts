import { projectsView } from '@/components/Layout/Navbar/navigation'

const view = (search: string) => projectsView(new URLSearchParams(search))

describe('projectsView', () => {
  it('should recognize each "Mi espacio" view by the sidebar link parameters', () => {
    expect(view('')).toBe('all')
    expect(view('requestState=accepted&requestState=kicked&sortBy=requestEnrollmentCount')).toBe(
      'mine'
    )
    expect(view('requestState=kicked&requestState=accepted')).toBe('mine')
    expect(view('requestState=pending&requestState=rejected')).toBe('requests')
    expect(view('isFavorite=true')).toBe('favorites')
  })

  it('should ignore the parameters the sidebar ignores, and fall back to all', () => {
    expect(view('generalSearch=ia&sortBy=name')).toBe('all')
    expect(view('isFavorite=true&generalSearch=ia')).toBe('favorites')
    expect(view('requestState=pending')).toBe('all')
  })
})
