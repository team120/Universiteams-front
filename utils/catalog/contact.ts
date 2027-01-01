import Urls from '../string/Urls'

// The text that stands for the project's code in NEXT_PUBLIC_INTEREST_FORM_URL
export const codePlaceholder = 'PROJECT_CODE'

// The "Me interesa" form with the project's code filled in, or undefined without a form
export const interestFormHref = (formUrl: string, code: string) =>
  Urls.externalHref(formUrl)?.replaceAll(codePlaceholder, encodeURIComponent(code))

// An email to ask for a correction, or to take the project out of the catalog
export const correctionHref = (contactMail: string, code: string) =>
  `mailto:${contactMail}?subject=${encodeURIComponent(`[UNIVERSITEAMS] Corrección o baja: ${code}`)}`
