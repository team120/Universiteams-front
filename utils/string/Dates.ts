//////////// DATE TOOLS ////////////

import dayjs from 'dayjs'

// Get current date & time with a filename-friendly format
const getDateTimeShort = () => {
  return new Date().toISOString().replace(/:/g, '-').replace('T', '_').split('.')[0]
}

// Formats the API's dates, which are date-only (e.g. "2026-10-22"). They are
// parsed as UTC midnight, so they are formatted in UTC too: in local time
// they would show the day before west of UTC (e.g. in Argentina)
const formatDate = (dateString: string | undefined) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString(undefined, { timeZone: 'UTC' })
}

// The API's date-only dates in words, e.g. "16 de marzo de 2020", in UTC like formatDate
const formatDateInWords = (dateString: string) =>
  new Date(dateString).toLocaleDateString('es-AR', { dateStyle: 'long', timeZone: 'UTC' })

// A date-only value for the API (e.g. "2026-10-22"), which stores it in a date column.
// Strings (the DateInput's value, or the API's own date) keep their calendar day as written;
// a Date keeps its local calendar day. toISOString() would shift a local midnight to the
// day before east of UTC
const toDateOnly = (date: string | Date) =>
  typeof date === 'string' ? date.slice(0, 10) : dayjs(date).format('YYYY-MM-DD')

// A moment (e.g. when a post was written) like X shows it, in the viewer's time zone:
// "ahora", "5 min", "3 h", "2 dic" (this year) or "2 dic 2025" (earlier years)
const formatRelativeTimestamp = (dateString: string, now: Date = new Date()) => {
  const date = new Date(dateString)
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (seconds < 60) return 'ahora'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h`
  const dayAndMonth = date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  return date.getFullYear() === now.getFullYear()
    ? dayAndMonth
    : `${dayAndMonth} ${date.getFullYear()}`
}

// A moment in full, e.g. "2 de diciembre de 2026, 11:24", in the viewer's time zone
const formatTimestampInWords = (dateString: string) => {
  const date = new Date(dateString)
  const day = date.toLocaleDateString('es-AR', { dateStyle: 'long' })
  const time = date.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  return `${day}, ${time}`
}

const Dates = {
  getDateTimeShort,
  formatDate,
  formatDateInWords,
  toDateOnly,
  formatRelativeTimestamp,
  formatTimestampInWords,
}
export default Dates
