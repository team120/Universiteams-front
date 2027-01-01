import {
  buildProjects,
  normalizeCode,
  parseFrsnList,
  parseFrsnSheet,
  parseRectoradoTable,
  personName,
  sentenceCase,
} from '../scripts/catalog/parse'
import type { PdfText } from '../scripts/catalog/parse'

const row = (...cells: string[]) => `<tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`
const header = row(
  'Codigo PID',
  'Regional',
  'Programa',
  'Denominación PID',
  'Fecha Inicio',
  'Fecha Fin',
  'Director'
)
const table = (...rows: string[]) => `<table><tbody>${header}${rows.join('')}</tbody></table>`
const cenizas = row(
  'MATCSN0008652',
  'San Nicolás',
  'Materiales',
  'VALORIZACIÓN DE CENIZAS &amp; BIOMASA',
  '1/4/2023',
  '31/3/2026',
  'PELOZO, GISELA'
)

// A project sheet like FRSN's: two columns, and words cut in fragments
const sheet = ({ coDirector = ['Guillermo C', 'AMPOMAR'] } = {}): PdfText[] => [
  { str: 'DENOMINACION:', x: 91, y: 760 },
  { str: 'CODIGO', x: 91, y: 733 },
  { str: ':', x: 128, y: 733 },
  { str: ' ', x: 131, y: 733 },
  { str: 'MATCSN', x: 134, y: 733 },
  { str: '8652', x: 162, y: 733 },
  { str: 'DIRECTOR', x: 91, y: 696 },
  { str: ':', x: 137, y: 696 },
  { str: 'CODIRECTOR', x: 303, y: 696 },
  { str: ':', x: 363, y: 696 },
  { str: 'Gi', x: 91, y: 682 },
  { str: 'sela', x: 100, y: 682 },
  { str: ' ', x: 118, y: 682 },
  { str: 'PELOZO', x: 120, y: 682 },
  ...coDirector.map((str, index) => ({ str, x: 303 + index * 53, y: 682 })),
  { str: 'INICIO: ', x: 91, y: 669 },
  { str: '01/04/2023', x: 126, y: 669 },
  { str: 'FINALIZACIÓN', x: 303, y: 669 },
  { str: ': ', x: 368, y: 669 },
  { str: '31/03/2027', x: 373, y: 669 },
  { str: 'INTEGRANTES FRSN:', x: 91, y: 655 },
  { str: 'Una Estudiante', x: 91, y: 642 },
  { str: 'RESUMEN TÉCNICO:', x: 91, y: 620 },
  { str: 'Los residuos derivados', x: 91, y: 606 },
]

describe('normalizeCode', () => {
  it.each([
    ['MATCSN0008652', 'MATCSN8652'],
    ['matcsn8652', 'MATCSN8652'],
    ['patcsn 10136', 'PATCSN10136'],
    ['CCECSN0010095TC', 'CCECSN10095TC'],
    ['SNMATCI48', 'SNMATCI48'],
    ['MEMATC260', 'MEMATC260'],
  ])('should turn %s into %s', (code, expected) => {
    expect(normalizeCode(code)).toBe(expected)
  })
})

describe('sentenceCase', () => {
  it.each([
    [
      'TRATAMIENTOS DE ACERO AISI 316L EN LA PROVINCIA DE SANTA FE. FASE II.',
      'Tratamientos de acero AISI 316L en la provincia de Santa Fe. Fase II',
    ],
    ['(impresión de pta)', '(Impresión de PTA)'],
    ['"DERIVADOR DE ENERGÍA"', 'Derivador de energía'],
    ['LA INGENIERÍA DE LA U.T.N. F.R.C.', 'La ingeniería de la U.T.N. F.R.C.'],
    [
      'DESARROLLO Y FABRICACIÓN DE GALLETAS SIN TACC, Ley Nº27.642',
      'Desarrollo y fabricación de galletas sin TACC, ley Nº27.642',
    ],
    // "ia" and "ros" only as whole words
    ['BIOLOGÍA Y CARROS CON IA', 'Biología y carros con IA'],
    ['Sistemas de Visión con Python', 'Sistemas de Visión con Python'],
  ])('should turn %s into %s', (title, expected) => {
    expect(sentenceCase(title)).toBe(expected)
  })
})

describe('personName', () => {
  it.each([
    ['INÉS, MARIANO NICOLÁS', 'Mariano Nicolás Inés'],
    ["D'ANDREA, ADRIAN FABIO", "Adrian Fabio D'Andrea"],
    ['GARCÍA, MARÍA DEL CARMEN', 'María del Carmen García'],
    ['SARAVIA, CÉSAR M.', 'César M. Saravia'],
    ['Gisela PELOZO', 'Gisela Pelozo'],
  ])('should turn %s into %s', (name, expected) => {
    expect(personName(name)).toBe(expected)
  })
})

describe("UTN's table", () => {
  it('should read each row', () => {
    expect(parseRectoradoTable(table(cenizas))).toEqual([
      {
        code: 'MATCSN8652',
        faculty: 'San Nicolás',
        area: 'Materiales',
        title: 'VALORIZACIÓN DE CENIZAS & BIOMASA',
        startDate: '2023-04-01',
        endDate: '2026-03-31',
        director: 'Gisela Pelozo',
      },
    ])
  })

  it('should fail when the columns or the dates change, instead of publishing wrong data', () => {
    expect(() => parseRectoradoTable(table(cenizas).replace('Programa', 'Director'))).toThrow(
      'changed its columns'
    )
    expect(() => parseRectoradoTable('<p>En mantenimiento</p>')).toThrow('changed its columns')
    expect(() => parseRectoradoTable(table(cenizas).replace('1/4/2023', '2023'))).toThrow(
      'Unexpected date'
    )
  })
})

describe("FRSN's list", () => {
  it('should read the numbered links to PDFs, and no other link', () => {
    const html = `
      <p><a href="https://frsn/01.pdf" target="_blank"><strong>01</strong>&#8211; Valorización de cenizas</a></p>
      <p><a href="https://frsn/12.pdf">12-Herramientas</a></p>
      <p><a href="https://frsn/reglamento.pdf">Reglamento</a> <a href="/contacto">Contacto</a></p>`
    expect(parseFrsnList(html)).toEqual([
      { pdfUrl: 'https://frsn/01.pdf', title: 'Valorización de cenizas' },
      { pdfUrl: 'https://frsn/12.pdf', title: 'Herramientas' },
    ])
  })
})

describe("FRSN's project sheet", () => {
  it('should read the code, the directors and the dates, and nothing of the team or the abstract', () => {
    expect(parseFrsnSheet(sheet())).toEqual({
      code: 'MATCSN8652',
      director: 'Gisela Pelozo',
      coDirector: 'Guillermo Campomar',
      startDate: '2023-04-01',
      endDate: '2027-03-31',
    })
  })

  it('should have no co-director when the sheet says so', () => {
    expect(parseFrsnSheet(sheet({ coDirector: ['No tiene'] }))).not.toHaveProperty('coDirector')
  })

  it('should fail on another layout', () => {
    expect(() => parseFrsnSheet(sheet().filter(({ str }) => str !== 'CODIRECTOR'))).toThrow(
      'not laid out'
    )
  })
})

describe('buildProjects', () => {
  const noOverrides = { remove: [], correct: {} }
  const rows = parseRectoradoTable(table(cenizas))
  const item = {
    title: 'valorización de cenizas con pta',
    pdfUrl: 'https://frsn/01.pdf',
    ...parseFrsnSheet(sheet()),
  }

  it("should join the sources by code, with FRSN's data first", () => {
    expect(buildProjects(rows, [item], noOverrides)).toEqual([
      {
        slug: 'matcsn8652',
        code: 'MATCSN8652',
        title: 'Valorización de cenizas con PTA',
        director: 'Gisela Pelozo',
        coDirector: 'Guillermo Campomar',
        faculty: 'San Nicolás',
        area: 'Materiales',
        startDate: '2023-04-01',
        endDate: '2027-03-31',
        sources: [
          { id: 'frsn', url: 'https://frsn/01.pdf' },
          { id: 'rectorado', url: expect.stringMatching(/^https:\/\/utn\.edu\.ar\//) },
        ],
      },
    ])
  })

  it("should take the area from the code when only FRSN's list has the project", () => {
    const [project] = buildProjects([], [{ ...item, code: 'SNTOEC977' }], noOverrides)
    expect(project.area).toBe('Tecnología de las Organizaciones')
    expect(() => buildProjects([], [item], noOverrides)).toThrow("doesn't tell the area")
  })

  it('should give each faculty and area one name', () => {
    const named = (faculty: string, area: string) => {
      const [project] = buildProjects([{ ...rows[0], faculty, area }], [], noOverrides)
      return [project.faculty, project.area]
    }
    expect(named('GENERAL PACHECO', 'Energia')).toEqual(['General Pacheco', 'Energía'])
    expect(named('Pacheco', 'Energía')).toEqual(['General Pacheco', 'Energía'])
    expect(named('MAR DEL PLATA', 'Materiales')[0]).toBe('Mar del Plata')
    expect(named('LA PLATA', 'Materiales')[0]).toBe('La Plata')
    expect(named('DEL NEUQUÉN', 'Materiales')[0]).toBe('Neuquén')
    expect(() => named('La Plata', 'Astrología')).toThrow('Unknown research area')
  })

  it('should apply the removals and corrections', () => {
    expect(buildProjects(rows, [], { remove: ['MATCSN8652'], correct: {} })).toEqual([])
    const correct = { MATCSN8652: { title: 'Otro título' } }
    expect(buildProjects(rows, [], { remove: [], correct })[0].title).toBe('Otro título')
  })

  it('should fail on a repeated code', () => {
    expect(() => buildProjects([...rows, ...rows], [], noOverrides)).toThrow('repeated')
    expect(() => buildProjects(rows, [item, item], noOverrides)).toThrow('repeated')
  })
})
