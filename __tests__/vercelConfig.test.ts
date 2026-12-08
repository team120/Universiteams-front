import { readFileSync } from 'fs'
import path from 'path'

// Production must deploy only from release tags (.github/workflows/cd.yml). If vercel.json let the
// Git integration deploy main, every merge would reach production without a release.
describe('vercel.json', () => {
  const config = JSON.parse(readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'))

  it('should turn off Git deployments of main', () => {
    expect(config.git?.deploymentEnabled?.main).toBe(false)
  })

  it('should leave Git deployments of other branches on, for previews', () => {
    expect(config.git?.deploymentEnabled).toEqual({ main: false })
  })
})
