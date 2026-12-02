import Dates from 'utils/string/Dates'

describe('Dates.formatDate', () => {
  it.each(['2026-10-22', '2026-10-22T00:00:00.000Z'])(
    'should keep the calendar day of %s in any time zone',
    (date) => {
      // Tests run in Argentina (UTC-3, see jest.global-setup.js), where local
      // time would show October 21
      const expected = new Date(Date.UTC(2026, 9, 22)).toLocaleDateString(undefined, {
        timeZone: 'UTC',
      })
      const argentina = new Date(date).toLocaleDateString(undefined, {
        timeZone: 'America/Argentina/Buenos_Aires',
      })

      expect(Dates.formatDate(date)).toBe(expected)
      expect(Dates.formatDate(date)).not.toBe(argentina)
    }
  )

  it('should show N/A when there is no date', () => {
    expect(Dates.formatDate(undefined)).toBe('N/A')
  })
})

describe('Dates.formatDateInWords', () => {
  it.each(['2020-03-16', '2020-03-16T00:00:00.000Z'])(
    'should write %s in Spanish words, keeping its calendar day',
    (date) => {
      expect(Dates.formatDateInWords(date)).toBe('16 de marzo de 2020')
    }
  )
})

describe('Dates.formatRelativeTimestamp', () => {
  const now = new Date('2026-12-02T15:00:00.000Z')
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString()
  const SECOND = 1000
  const MINUTE = 60 * SECOND
  const HOUR = 60 * MINUTE

  it.each([
    ['now', 0, 'ahora'],
    ['59 seconds', 59 * SECOND, 'ahora'],
    ['1 minute', MINUTE, '1 min'],
    ['5 minutes', 5 * MINUTE, '5 min'],
    ['59 minutes', 59 * MINUTE, '59 min'],
    ['1 hour', HOUR, '1 h'],
    ['3 hours', 3 * HOUR, '3 h'],
    ['23 hours 59 minutes', 23 * HOUR + 59 * MINUTE, '23 h'],
  ])('should show %s ago as "%s"', (_label, ms, expected) => {
    expect(Dates.formatRelativeTimestamp(ago(ms), now)).toBe(expected)
  })

  it('should show "ahora" for a date in the future (clock skew)', () => {
    expect(Dates.formatRelativeTimestamp(new Date(now.getTime() + 30_000).toISOString(), now)).toBe(
      'ahora'
    )
  })

  it('should show day and month for older dates of the same year', () => {
    expect(Dates.formatRelativeTimestamp(ago(24 * HOUR), now)).toBe('1 dic')
    expect(Dates.formatRelativeTimestamp('2026-03-05T15:00:00.000Z', now)).toBe('5 mar')
  })

  it('should add the year for dates of earlier years', () => {
    expect(Dates.formatRelativeTimestamp('2025-12-02T15:00:00.000Z', now)).toBe('2 dic 2025')
  })

  it('should compare calendar years across New Year', () => {
    const jan1 = new Date('2027-01-01T15:00:00.000Z')
    expect(Dates.formatRelativeTimestamp('2026-12-31T12:00:00.000Z', jan1)).toBe('31 dic 2026')
    expect(Dates.formatRelativeTimestamp('2027-01-01T14:59:00.000Z', jan1)).toBe('1 min')
    expect(Dates.formatRelativeTimestamp('2027-01-01T03:00:00.000Z', jan1)).toBe('12 h')
  })
})

describe('Dates.formatTimestampInWords', () => {
  it('should show the full date and time in the viewer time zone', () => {
    expect(Dates.formatTimestampInWords('2026-12-02T14:24:00.000Z')).toBe(
      '2 de diciembre de 2026, 11:24'
    )
  })

  it("should write the moment's day in the viewer's time zone", () => {
    // 01:00 UTC is still March 15 in Argentina (UTC-3, see jest.global-setup.js)
    expect(Dates.formatTimestampInWords('2020-03-16T01:00:00.000Z')).toBe(
      '15 de marzo de 2020, 22:00'
    )
  })
})

describe('Dates.toDateOnly', () => {
  it.each(['2026-10-22', '2026-10-22T00:00:00.000Z'])(
    'should keep the calendar day of the API date %s',
    (date) => {
      expect(Dates.toDateOnly(date)).toBe('2026-10-22')
    }
  )

  it('should keep the local calendar day of a picked Date', () => {
    // Local midnight in UTC-3 is 03:00 UTC; east of UTC it would be the day before in UTC
    expect(Dates.toDateOnly(new Date(2026, 9, 22))).toBe('2026-10-22')
  })
})
