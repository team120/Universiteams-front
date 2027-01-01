import type { CatalogProject } from '../../utils/catalog/types.ts'
import properWords from './properWords.ts'

export interface TableRow {
  code: string
  faculty: string
  area: string
  title: string
  startDate: string
  endDate: string
  director: string
}

export interface ListItem {
  title: string
  pdfUrl: string
}

export interface ProjectSheet {
  code: string
  director: string
  coDirector?: string
  startDate: string
  endDate: string
}

// A text fragment of a PDF, with its position on the page
export interface PdfText {
  str: string
  x: number
  y: number
}

export interface Overrides {
  // Codes that must not be published, e.g. because a director asked for it
  remove: string[]
  // Fields to fix, by code
  correct: Record<string, Partial<Omit<CatalogProject, 'code' | 'slug' | 'sources'>>>
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' }

const withoutTags = (html: string) =>
  html
    .split('<')
    .map((part, index) => (index === 0 ? part : part.slice(part.indexOf('>') + 1)))
    .join('')

const text = (html: string) =>
  withoutTags(html)
    .replace(/&#(x?)([\da-f]+);/gi, (_, hex, code) =>
      String.fromCodePoint(parseInt(code, hex ? 16 : 10))
    )
    .replace(/&(\w+);/g, (entity, name) => entities[name] ?? entity)
    .replace(/\s+/g, ' ')
    .trim()

// The same project is MATCSN0008652 in one source and matcsn8652 in the other
export const normalizeCode = (code: string) =>
  code
    .toUpperCase()
    .replace(/\s/g, '')
    .replace(/^([A-Z]+)0+(?=\d)/, '$1')

// 1/4/2023 -> 2023-04-01
const isoDate = (date: string) => {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(date.trim())
  if (!match) throw new Error(`Unexpected date: "${date}"`)
  return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const notInWord = { before: '(?<![\\p{L}\\d])', after: '(?![\\p{L}\\d])' }
// Longest first, so "Gran La Plata" wins over "La Plata"
const properWordsPattern = new RegExp(
  `${notInWord.before}(${[...properWords]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|')})${notInWord.after}`,
  'giu'
)
const properWordOf = new Map(properWords.map((word) => [word.toLowerCase(), word]))

const capitalsRatio = (title: string) =>
  (title.match(/\p{Lu}/gu)?.length ?? 0) / (title.match(/\p{L}/gu)?.length || 1)

// Most titles are published in all caps, some with a few lowercase words, and FRSN's without the
// capitals of acronyms. Titles in mixed case stay as they are
export const sentenceCase = (published: string) => {
  const title = published.replace(/^"([^"]*)"\.?$/, '$1')
  const cased =
    capitalsRatio(title) > 0.5 || title.slice(1) === title.slice(1).toLowerCase()
      ? title
          .toLowerCase()
          .replace(/[\p{L}\d.-]*\d[\p{L}\d]*/gu, (word) => word.toUpperCase())
          .replace(properWordsPattern, (word) => properWordOf.get(word.toLowerCase()) ?? word)
      : title
  return cased
    .replace(/(^[^\p{L}\d]*|\.\s+)(\p{Ll})/gu, (_, before, letter) => before + letter.toUpperCase())
    .replace(/(?<=[^\s.]{2})\.$/, '')
}

const particles = new Set(['de', 'del', 'la', 'las', 'los', 'y'])

// INÉS, MARIANO NICOLÁS -> Mariano Nicolás Inés
export const personName = (name: string) => {
  const [surname, given = ''] = name.split(',')
  return `${given} ${surname}`
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word) =>
      particles.has(word)
        ? word
        : word.replace(/(^|['’-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase())
    )
    .join(' ')
}

const tableHeader = [
  'Codigo PID',
  'Regional',
  'Programa',
  'Denominación PID',
  'Fecha Inicio',
  'Fecha Fin',
  'Director',
]

// UTN Rectorado's page: one table, a project per row
export const parseRectoradoTable = (html: string): TableRow[] => {
  const table = /<table[\s\S]*?<\/table>/.exec(html)?.[0] ?? ''
  const [header, ...rows] = [...table.matchAll(/<tr[\s\S]*?<\/tr>/g)].map(([row]) =>
    [...row.matchAll(/<t[dh]\b[\s\S]*?<\/t[dh]>/g)].map(([cell]) => text(cell))
  )
  if (header?.join() !== tableHeader.join()) {
    throw new Error(`UTN's table changed its columns: ${header?.join()}`)
  }
  return rows.map(([code, faculty, area, title, start, end, director]) => ({
    code: normalizeCode(code),
    faculty,
    area,
    title,
    startDate: isoDate(start),
    endDate: isoDate(end),
    director: personName(director),
  }))
}

// FRSN's page: each project is a numbered link to its PDF. The codes next to the links have
// typos, so the code comes from the PDF
export const parseFrsnList = (html: string): ListItem[] =>
  [...html.matchAll(/<a\b[^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/g)].flatMap(
    ([, pdfUrl, label]) => {
      const numbered = /^\d+\s*[–-]\s*(.+)$/.exec(text(label))
      return numbered ? [{ pdfUrl, title: numbered[1] }] : []
    }
  )

// The sheet has two columns: director | co-director, start | end. Reads only those cells and the
// code. It must never read "INTEGRANTES FRSN" (the team, which includes students) or "RESUMEN
// TÉCNICO" (the abstract, published without a license)
export const parseFrsnSheet = (items: PdfText[]): ProjectSheet => {
  const rows = new Map<number, PdfText[]>()
  for (const item of items) {
    const y = [...rows.keys()].find((key) => Math.abs(key - item.y) < 3) ?? item.y
    rows.set(y, [...(rows.get(y) ?? []), item])
  }
  const lines = [...rows.entries()]
    .sort(([a], [b]) => b - a)
    .map(([, row]) => row.sort((a, b) => a.x - b.x))
  const lineText = (line: PdfText[]) =>
    line
      .map(({ str }) => str)
      .join('')
      .replace(/\s+/g, ' ')
      .trim()

  const end = lines.findIndex((line) => /INTEGRANTES|RESUMEN/.test(lineText(line)))
  const sheet = lines.slice(0, end === -1 ? undefined : end)
  const find = (pattern: RegExp) => sheet.findIndex((line) => pattern.test(lineText(line)))
  const labels = find(/^DIRECTOR.*CODIRECTOR/)
  const dates = find(/INICIO.*FINALIZACI[ÓO]N/)
  const code = /^CODIGO\s*:\s*(.+)$/.exec(lineText(sheet[find(/^CODIGO/)] ?? []))?.[1]
  const split = sheet[labels]?.find(({ str }) => /CODIRECTOR/.test(str))?.x
  const [start, finish] =
    lineText(sheet[dates] ?? [])
      .match(/\d{1,2}\/\d{1,2}\/\d{4}/g)
      ?.map(isoDate) ?? []
  if (!code || !split || dates <= labels || !start || !finish) {
    throw new Error('The PDF is not laid out like the other project sheets')
  }

  const names = sheet.slice(labels + 1, dates)
  const column = (inColumn: (x: number) => boolean) =>
    names
      .map((line) => lineText(line.filter(({ x }) => inColumn(x))))
      .join(' ')
      .trim()
  const director = column((x) => x < split - 1)
  const coDirector = column((x) => x >= split - 1)
  if (!director) throw new Error(`${code} has no director`)
  return {
    code: normalizeCode(code),
    director: personName(director),
    ...(coDirector && !/^no tiene$/i.test(coDirector) && { coDirector: personName(coDirector) }),
    startDate: start,
    endDate: finish,
  }
}

// The names of the same faculty or area change between rows
const facultyNames: Record<string, string> = {
  concepción: 'Concepción del Uruguay',
  pacheco: 'General Pacheco',
  'del neuquén': 'Neuquén',
}
const facultyName = (name: string) =>
  facultyNames[name.toLowerCase()] ??
  personName(name).replace(/^(la|del) /, (word) => word[0].toUpperCase() + word.slice(1))

const areaNames: [RegExp, string][] = [
  [/^Análisis de Señales/i, 'Análisis de Señales, Modelado y Simulación'],
  [/^Aplicaciones Mecánicas/i, 'Aplicaciones Mecánicas y Mecatrónica'],
  [/^Electrónica/i, 'Electrónica, Computación y Comunicaciones'],
  [/^Energ[ií]a/i, 'Energía'],
  [/^Estructuras? y Construcciones/i, 'Estructuras y Construcciones Civiles'],
  [/^Igualdad de Género/i, 'Igualdad de Género y Diversidad'],
  [/^(Ing\.|Ingeniería) Clínica/i, 'Ingeniería Clínica y Bioingeniería'],
  [/^Ingeniería de Procesos/i, 'Ingeniería de Procesos, Biotecnología y Tecnología de Alimentos'],
  [/^Materiales/i, 'Materiales'],
  [/^Medio Ambiente/i, 'Medio Ambiente, Contingencias y Desarrollo Sustentable'],
  [/^Sistemas de Información/i, 'Sistemas de Información e Informática'],
  [/^Tecnolog[ií]a de las Organizaciones/i, 'Tecnología de las Organizaciones'],
  [/^Tecnología Educativa/i, 'Tecnología Educativa y Enseñanza de la Ingeniería'],
  [/^Transporte/i, 'Transporte y Vías de Comunicación'],
]
const areaName = (name: string) => {
  const known = areaNames.find(([pattern]) => pattern.test(name))?.[1]
  if (!known) throw new Error(`Unknown research area: "${name}"`)
  return known
}

// UTN's codes since 2025 are faculty + area + type + number (SN MA EC 882). FRSN lists projects
// newer than the table, which has the area of the others
const areaByCode: Record<string, string> = {
  AM: 'Aplicaciones Mecánicas',
  AS: 'Análisis de Señales',
  CC: 'Electrónica',
  EC: 'Estructuras y Construcciones',
  EN: 'Energía',
  GD: 'Igualdad de Género',
  IC: 'Ingeniería Clínica',
  MA: 'Materiales',
  MS: 'Medio Ambiente',
  PA: 'Ingeniería de Procesos',
  SI: 'Sistemas de Información',
  TE: 'Tecnología Educativa',
  TO: 'Tecnología de las Organizaciones',
  TV: 'Transporte',
}
const areaOfCode = (code: string) => {
  const area = areaByCode[/^SN([A-Z]{2})/.exec(code)?.[1] ?? '']
  if (!area) throw new Error(`${code} is not in UTN's table and its code doesn't tell the area`)
  return area
}

export const rectoradoUrl =
  'https://utn.edu.ar/es/secretaria-sctyp/programas/proyectos-i-d/principal-vh'
export const frsnUrl = 'https://www.frsn.utn.edu.ar/?page_id=198'

// Joins the sources by code. FRSN's data wins: it is newer and maintained by the faculty
export const buildProjects = (
  rows: TableRow[],
  sheets: (ListItem & ProjectSheet)[],
  overrides: Overrides
): CatalogProject[] => {
  const projects = new Map<string, CatalogProject>()
  for (const row of rows) {
    if (projects.has(row.code)) throw new Error(`${row.code} is repeated in UTN's table`)
    projects.set(row.code, {
      slug: row.code.toLowerCase(),
      code: row.code,
      title: sentenceCase(row.title),
      director: row.director,
      faculty: facultyName(row.faculty),
      area: areaName(row.area),
      startDate: row.startDate,
      endDate: row.endDate,
      sources: [{ id: 'rectorado', url: rectoradoUrl }],
    })
  }
  const listed = new Set<string>()
  for (const { code, title, pdfUrl, director, coDirector, startDate, endDate } of sheets) {
    if (listed.has(code)) throw new Error(`${code} is repeated in FRSN's list`)
    listed.add(code)
    const row = projects.get(code)
    projects.set(code, {
      slug: code.toLowerCase(),
      code,
      title: sentenceCase(title),
      director,
      ...(coDirector && { coDirector }),
      faculty: 'San Nicolás',
      area: row?.area ?? areaName(areaOfCode(code)),
      startDate,
      endDate,
      sources: [{ id: 'frsn', url: pdfUrl }, ...(row?.sources ?? [])],
    })
  }
  for (const code of [...overrides.remove, ...Object.keys(overrides.correct)]) {
    if (!projects.has(code)) console.warn(`overrides.json names ${code}, which no source lists`)
  }
  return [...projects.values()]
    .filter(({ code }) => !overrides.remove.includes(code))
    .map((project) => ({ ...project, ...overrides.correct[project.code] }))
    .sort((a, b) => a.faculty.localeCompare(b.faculty, 'es') || a.code.localeCompare(b.code, 'es'))
}
