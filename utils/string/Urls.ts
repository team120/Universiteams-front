//////////// URL TOOLS ////////////

// A link to a site outside the app from what a user typed, e.g. a project's web.
// Adds https:// when there's no scheme (as in the project form's placeholder), and
// returns undefined for anything that isn't http or https (javascript:, data:, ...)
const externalHref = (value: string | undefined | null): string | undefined => {
  const trimmed = value?.trim()
  if (!trimmed) return undefined

  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed)
  try {
    const url = new URL(hasScheme ? trimmed : `https://${trimmed}`)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined
  } catch {
    return undefined
  }
}

const Urls = { externalHref }
export default Urls
