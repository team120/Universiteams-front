// Reads the two public lists of UTN's research projects and writes data/catalog/projects.json.
// Run it with `npm run catalog:extract`; see "Catalog" in README.md
import { readFileSync, writeFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { CatalogData } from '../../utils/catalog/types.ts'
import {
  buildProjects,
  frsnUrl,
  parseFrsnList,
  parseFrsnSheet,
  parseRectoradoTable,
  rectoradoUrl,
} from './parse.ts'
import type { Overrides, PdfText } from './parse.ts'

const dataPath = new URL('../../data/catalog/', import.meta.url)
// FRSN's server refuses connections when requests come in a burst
const pauseMs = 4000
const attempts = 5

const download = async (url: string): Promise<Response> => {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'UniversiteamsCatalog/1.0 (+https://www.universiteams.com)' },
        signal: AbortSignal.timeout(60_000),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response
    } catch (error) {
      if (attempt === attempts) throw new Error(`Could not read ${url}`, { cause: error })
      console.warn(`Retrying ${url}: ${error}`)
      await sleep(pauseMs * 2 ** attempt)
    }
  }
}

const readFirstPage = async (data: ArrayBuffer): Promise<PdfText[]> => {
  const pdf = await getDocument({ data: new Uint8Array(data), verbosity: 0 }).promise
  const { items } = await (await pdf.getPage(1)).getTextContent()
  return items.flatMap((item) =>
    'str' in item ? [{ str: item.str, x: item.transform[4], y: item.transform[5] }] : []
  )
}

const rows = parseRectoradoTable(await (await download(rectoradoUrl)).text())
const list = parseFrsnList(await (await download(frsnUrl)).text())
if (rows.length === 0 || list.length === 0) throw new Error('A source has no projects')

const sheets = []
for (const item of list) {
  await sleep(pauseMs)
  const pdf = await (await download(item.pdfUrl)).arrayBuffer()
  try {
    sheets.push({ ...item, ...parseFrsnSheet(await readFirstPage(pdf)) })
  } catch (error) {
    throw new Error(`Could not parse ${item.pdfUrl}`, { cause: error })
  }
}

const overrides: Overrides = JSON.parse(readFileSync(new URL('overrides.json', dataPath), 'utf8'))
const projects = buildProjects(rows, sheets, overrides)
const readOn = new Date().toLocaleDateString('sv-SE', {
  timeZone: 'America/Argentina/Buenos_Aires',
})
const data: CatalogData = {
  sources: {
    frsn: { name: 'UTN Facultad Regional San Nicolás', url: frsnUrl, readOn },
    rectorado: { name: 'UTN Rectorado', url: rectoradoUrl, readOn },
  },
  projects,
}
writeFileSync(new URL('projects.json', dataPath), `${JSON.stringify(data, null, 2)}\n`)
console.log(`${projects.length} projects (UTN: ${rows.length}, FRSN: ${sheets.length})`)
