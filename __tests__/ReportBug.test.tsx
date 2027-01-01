import '@testing-library/jest-dom/extend-expect'
import { render, screen } from '../utils/tests'
import ReportBug from '@/components/Help/ReportBug'

describe('ReportBug', () => {
  it('should enable the submit button once the app loads', () => {
    render(<ReportBug />)
    expect(screen.getByRole('button', { name: 'Reportar bug' })).toBeEnabled()
  })
})
