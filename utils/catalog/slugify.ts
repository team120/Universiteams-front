// "Medio Ambiente, Contingencias" -> "medio-ambiente-contingencias"
export const slugify = (value: string) =>
  withoutAccents(value)
    .replace(/[^a-z\d]+/g, '-')
    .replace(/^-|-$/g, '')

// For comparing text: lowercase and without accents
export const withoutAccents = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
