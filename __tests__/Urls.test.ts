import Urls from 'utils/string/Urls'

describe('Urls.externalHref', () => {
  it.each([
    ['https://robots.example.com', 'https://robots.example.com/'],
    ['http://robots.example.com/proyectos/20', 'http://robots.example.com/proyectos/20'],
    [
      'www.universidadRobotica.com/projectos/20',
      'https://www.universidadrobotica.com/projectos/20',
    ],
    ['  robots.example.com  ', 'https://robots.example.com/'],
  ])('should link %s as %s', (value, href) => {
    expect(Urls.externalHref(value)).toBe(href)
  })

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'mailto:equipo@example.com',
    'https://',
    '',
    '   ',
    undefined,
    null,
  ])('should not link %p', (value) => {
    expect(Urls.externalHref(value)).toBeUndefined()
  })
})
