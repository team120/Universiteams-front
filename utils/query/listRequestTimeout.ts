// The lists answer in well under a second. Without a limit, a request on a stalled connection
// never fails, so the page can't tell the user that something is wrong.
export const listRequestTimeout = 10_000
