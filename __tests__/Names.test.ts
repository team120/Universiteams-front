import Names from 'utils/string/Names'

describe('Names.initials', () => {
  it('should take the first letter of each name, in upper case', () => {
    expect(Names.initials('camila', 'Villa')).toBe('CV')
  })

  it('should keep accented letters', () => {
    expect(Names.initials('Óscar', 'Ñúñez')).toBe('ÓÑ')
  })
})
