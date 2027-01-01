//////////// ENV TOOLS ////////////

// Working mode
const mode: string = 'dev' // To-Do: move this variable into a .env file

// Base backend API
const backendAPI: string =
  mode == 'prod' // To-Do: there should be a value for prod in the general .env file
    ? (process.env.NEXT_PUBLIC_BACKEND_HOST ?? '')
    : (process.env.NEXT_PUBLIC_BACKEND_HOST ?? '')

// Team 120 contact mail
const contactMail: string = process.env.NEXT_PUBLIC_CONTACT ?? ''

// Origin of the public site, for absolute URLs (metadata, sitemap, robots). Without the variable
// it's production's, so a missing one can't publish another host's URLs
const siteUrl: string = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.universiteams.com'

// Form of the "Me interesa" link of scraped projects. Without it, the link isn't shown
const interestFormUrl: string = process.env.NEXT_PUBLIC_INTEREST_FORM_URL ?? ''

const Env = { mode, backendAPI, contactMail, siteUrl, interestFormUrl }
export default Env
