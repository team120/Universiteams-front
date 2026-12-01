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

describe('Dates.formatTimestampInWords', () => {
  it("should write the moment's day in the viewer's time zone", () => {
    // 01:00 UTC is still March 15 in Argentina (UTC-3, see jest.global-setup.js)
    expect(Dates.formatTimestampInWords('2020-03-16T01:00:00.000Z')).toBe('15 de marzo de 2020')
  })
})
