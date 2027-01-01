# Universiteams-front
Pro Scientific Dissemination &amp; Volunteering

## Getting started

### Nodejs

Install [Node.js](https://nodejs.org/es/) 24 (LTS), the major version specified in `.nvmrc` and required by `package.json`. Clone this repository and run `npm ci` to install dependencies from the lockfile.

### Make

Only in case you happen to use Windows install [Chocolatey package manager](https://chocolatey.org/install)
Then install Make with the following command:

```bash
$ choco install make
```

## Fonts

Inter and Source Serif 4 are self-hosted with `next/font/google` (`src/app/fonts.ts`). `next build` and `next dev` download them from Google Fonts at build time, so the build needs network access; at runtime nothing is requested from Google.

## Component styles

The design system's component defaults live in `src/app/themeComponents.ts` (sizes, variants, fields, badges, tabs, tables, menus, modals, notifications, `Paper` and `Card`) and `styles/components/_mantine.scss` (focus ring, hover, field error icon). Prefer the shared defaults over restyling individual instances.

- Controls use the Cómoda density: buttons, inputs, segmented controls, action icons and pagination controls are 36 px high by default, 30 px for `size="xs"` and 42 px for `size="lg"`. Inputs and pagination controls use 14 px text.
- `Badge` is an outlined, uppercase, muted badge by default (`variant="outline"`, `color="gray"`).
- `Paper` and `Card` are a surface with a 1 px border, radius lg and no shadow.
- `components/Common/EmptyState` and `ErrorState` are the shared empty and error states (`data-testid` `empty-state` and `error-state`). The default `ErrorState` title is "Algo salió mal"; when an `onRetry` callback is provided, it shows a "Reintentar" button that calls it.

## Style guide

With `make dev` running, [http://localhost:3000/dev/style-guide](http://localhost:3000/dev/style-guide) shows every token and component of the design system rendered with the real theme, in light and dark mode (switch at the top). The code is the source of truth for the design system: build new screens from this page, add new shared components to it (`components/StyleGuide/`), and check it after changing the theme. The route answers 404 in production builds and nothing links to it.

## Environment variables

Copy [`.env.example`](.env.example) to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable                   | Description                                                      |
| :------------------------- | :--------------------------------------------------------------- |
| `NEXT_PUBLIC_BACKEND_HOST` | Backend API base URL. `http://localhost:3000/api` for the local stack (through the dev proxy) |
| `BACKEND_PROXY_TARGET`     | Where the server proxies `/api`: `http://api.localhost` in dev. Vercel previews set it too; unset in production |
| `NEXT_PUBLIC_CONTACT`      | Contact email shown in the Help and About pages and in the catalog |
| `NEXT_PUBLIC_SITE_URL`     | Public origin of the site, without a path: the base of the absolute URLs in the metadata, `/sitemap.xml` and `/robots.txt`. Defaults to `https://www.universiteams.com` |
| `NEXT_PUBLIC_INTEREST_FORM_URL` | Form that "Me interesa" opens in the [catalog](#catalog). Unset, the button isn't shown |

With that configuration, the browser makes API requests to `http://localhost:3000` and the dev server forwards `/api/*` to the backend. The login cookies are then first-party, which WebKit (Safari) requires for this setup. The backend's dev env must use `SAME_SITE_POLICY=lax` and `SECURE_COOKIE=false` (see the backend README). If the dev server runs on another port, change the port in `NEXT_PUBLIC_BACKEND_HOST` too, so the app and its API requests stay on the same origin.

The frontend needs the backend running. Start it with `make dev` in the [backend repository](https://github.com/team120/Universiteams).

## Run a server

To run a server on _development mode_ you need to execute:

```bash
make dev
```

To be able to visualize the dev server running, you must open [http://localhost:3000](http://localhost:3000/).

> By default, the utilized port will be 3000, but this can be configured and changed for other port.

To build the system for production you must execute:

```bash
make build
```

To run a server on _production mode_ you need to execute:

```bash
make prod
```

## Checks

CI runs these on every pull request. Run them before pushing:

```bash
npm run test                # Jest + Testing Library, in __tests__/
npx eslint src components   # lint (npm run lint applies the fixes); config in eslint.config.mjs
npm run prettier-check      # format (npm run prettier rewrites the files)
npm run typecheck           # next typegen, then tsc --noEmit
```

Changes under `terraform/` also need, run in `terraform/`:

```bash
terraform init -backend=false   # once; no credentials needed
terraform fmt -check -recursive
terraform validate
terraform test                  # against a mocked Vercel provider
```

`next-env.d.ts` isn't committed: Next.js generates it, along with the route types in `.next/types` (`.next/dev/types` in development). `next dev`, `next build` and `next typegen` all write it, so `npm run typecheck` works after installing dependencies on a fresh clone. A plain `npx tsc --noEmit` only works once one of them has run.

## Deployment

Production is [www.universiteams.com](https://www.universiteams.com), on Vercel; `universiteams.com` redirects there. Terraform manages the Vercel project, in [`terraform/`](terraform/README.md), whose runbook covers the setup.

- **Production** deploys only from a stable release tag (`vX.Y.Z`), which merging the release PR creates: CD (`.github/workflows/cd.yml`) builds and deploys it. A merge to `main` doesn't deploy.
- **Rolling back:** run CD by hand on the previous tag.
- **Previews:** each pull request gets one, behind a Vercel login. Previews proxy `/api` to the production API, so what you do there changes production data.

## Repository edit

App Router routes live in `src/app/`, where `src/app/layout.tsx` defines the shared root layout. The root URL (`/`) redirects to `/projects` in `next.config.js`.

Reusable UI components live in `components/` and are used by pages and layouts.

## Rendering

How each kind of page is rendered, and whether search engines may index it:

| Pages | Data | Rendering | Indexed |
| :---- | :--- | :-------- | :------ |
| `/about`, `/help` | None | Static, with the content in the HTML | Yes |
| `/catalog` and the pages under it ([Catalog](#catalog)) | Committed JSON, which changes only when extracted again | Static generation at build time: `generateStaticParams`, and `dynamicParams = false` so unknown slugs answer 404. Vercel serves the HTML from its CDN; nothing runs per request | Yes |
| The catalog later, edited by directors through the API | API | Incremental static regeneration: static pages regenerated on a `revalidate` interval, or on demand with `revalidatePath`/`revalidateTag` after an edit | Yes |
| `/account/*`, editing, anything per user | The session | Dynamic or client-rendered | Never |
| `/projects`, `/users`, `/institutions`, `/facilities`, `/departments` and the pages under them | API, with demo data | Client-rendered | `noindex` while they show demo data |

The catalog isn't rendered per request because nothing in it changes per request: static pages are faster, cost nothing per visit, and carry their metadata in the first HTML response, which is what crawlers read. Keep `cacheComponents` off in `next.config.js`: with it on, the `dynamicParams` and `revalidate` exports stop working.

To add an indexable page:

1. Export its `metadata` (or `generateMetadata`) from a server component, with a `title`, a `description` and its `alternates.canonical` path. The root layout (`src/app/layout.tsx`) has the title template (`%s · Universiteams`), the default description and the Open Graph defaults.
2. Add its path to `src/app/sitemap.ts`.
3. Add its top-level segment to `serverRenderedSegments` in `components/Layout/Layout.tsx`. Without it, the HTML has only the splash logo until JavaScript loads. Its components then render on the server too, so their first render can't depend on the browser.
   - Don't put a `loading.tsx` in the segment or in `src/app/`: Next.js would send the skeleton first, and the content in a hidden element that only JavaScript shows.
4. For structured data, render `components/Common/JsonLd/JsonLd.tsx` with a schema.org object.

The demo pages get `noindex` and the "Datos de demostración" banner (a `region`, test id `demo-banner`) from the `layout.tsx` of their segment. `robots.txt` doesn't disallow them: a crawler has to read a page to see its `noindex`.

## Catalog

`/catalog` publishes the research projects that UTN lists on its websites, as an experiment ([#323](https://github.com/team120/Universiteams-front/issues/323)): static pages from the committed `data/catalog/projects.json`, without the API or accounts.

- `/catalog`: every project, 20 per page, with a search and filters by faculty, area, status and start year. They run in the browser and live in the URL (`q`, `faculty`, `area`, `status`, `year`, `page`). The top bar's search isn't shown in the catalog, because it looks in the app's demo projects.
- `/catalog/faculties/<faculty>` and `/catalog/areas/<area>`: landing pages with all the projects of each one.
- `/catalog/projects/<code>`: a project's facts, sources, and the links to ask for a correction and to "Me interesa".

Test ids: `catalog-page`, `catalog-disclaimer`, `catalog-count`, `catalog-card` and its `catalog-card-title` (the link), `catalog-card-meta` and `catalog-card-director`, `catalog-facet-link`, `catalog-project-status`, `catalog-project-facts`, `catalog-project-source`, `catalog-project-interest`, `catalog-project-correction`.

### Data

```bash
npm run catalog:extract   # about two minutes: FRSN's server refuses fast requests
```

`scripts/catalog/` reads two lists and joins them by project code: [UTN Rectorado's table](https://utn.edu.ar/es/secretaria-sctyp/programas/proyectos-i-d/principal-vh) of every faculty, and [FRSN's list](https://www.frsn.utn.edu.ar/?page_id=198), one PDF per project, whose data wins because it's newer. It fails, without writing anything, when a source changes its format. Review the diff of `projects.json` before committing it:

- Most titles are published in all caps, and the script turns them into sentence case. Add the proper nouns and acronyms that lost their capitals to `scripts/catalog/properWords.ts`.
- To correct a project or take it out, edit `data/catalog/overrides.json` and run the script again, so the next extraction keeps the change: `"remove": ["MATCSN8652"]`, or `"correct": { "MATCSN8652": { "title": "..." } }`.

To add a source, write its parser in `scripts/catalog/parse.ts`, join it in `buildProjects`, and add its id to `CatalogSourceId` in `utils/catalog/types.ts`. `__tests__/catalogData.test.ts` checks the committed data.

What the catalog never publishes:

- The team's members. They include students; only directors and co-directors are read from the PDFs.
- An abstract without the right to republish it, stated in `abstractBasis`. Neither source has a license, so there are none today.
- University logos.

The status isn't in the data, because no source states it: it comes from the end date, on the day of the build. Most UTN projects end on 31 March, so release after that date to update the site.

### "Me interesa"

The button opens a form (e.g. a Google Form) with the project's code filled in. To connect one: in Google Forms, open "Get pre-filled link", write `PROJECT_CODE` as the code's answer, and use the link as `NEXT_PUBLIC_INTEREST_FORM_URL`. In production and previews, set the Terraform variable `interest_form_url`. Active projects show the button; finished ones don't.

### Measuring

Vercel Web Analytics counts the views of each page, without cookies. The Hobby plan includes 50,000 events per month and no custom events, so the interest in a project is counted by the form's answers.

## Documentation about Next.js

Important and interesting documentation of Next.js can be consulted at:

-   [Nextjs.org/docs](https://nextjs.org/docs) - Features and functionalities of Next.js
-   [Nextjs.org/learn](https://nextjs.org/learn) - Interactive tutorial about Next.js

## Dependencies

Dependabot npm version-update PRs are paused (`open-pull-requests-limit: 0` in `.github/dependabot.yml`). To turn them back on, remove that line. Dependabot alerts are a separate repository setting and are not affected.

## Admin tables

The institutions, facilities and departments admin pages (admin users only) share `components/Common/AdminTable/AdminTable.tsx`, built on TanStack Table and Mantine `Table`. It supports sorting (click a column header), a global search box, client-side pagination (10 rows per page, with the current page kept when data refreshes if that page still exists), and create and edit forms in modals with row delete actions. It has no column filters, column pinning, density toggle or rows-per-page selector. Rows and cells carry `data-testid`s (`admin-table-row`, `admin-table-cell-<column>`, `admin-table-header-<column>`, ...) for the Playwright suite.

## Projects list

`/projects` shows a heading for the current view and lists 10 projects per page as a `ul` (`role="list"`) of cards (`components/Project/ProjectItem.tsx`), 16 px apart (12 px at widths up to the CSS `sm` breakpoint, 48em). Each card shows the name as an `h2` whose link goes to the project, then a meta line (type, "Descontinuado" for a discontinued project, the first department with `+N` for the others, institution · facility, "desde <year>"), the summary clamped to two lines when present, and the interests as tags. The title link is stretched over the card, so clicking outside its controls opens the project. The controls keep their own action: an interest tag filters the list by that interest, and the requests pill ("1 solicitud" or "N solicitudes", shown to the project's leader and admins when there are pending requests) opens the Solicitudes tab. The department and the leader are plain text; only the department has a filter in the bar. The leader shows as "Líder <name>", with " · +N" for other members. If the project has members but no leader, the card shows "1 persona" or "N personas". At widths up to 48em the actions move below the card's content.

The join control (`components/Enrollment/Request/EnrollmentButtonRequest.tsx`, also on the project page) says the user's state in words: "Solicitar inscripción"; "Solicitud pendiente", "Eres miembro" or "Eres líder", and "Invitación recibida", each with a menu of options; "Has sido rechazado" and "Has sido expulsado", which open their message. The favorite is one button with the heart and the count ("Guardar en marcadores", `aria-pressed`). Test ids: `project-card` and its `project-card-title` (the link), `project-card-meta`, `project-card-summary`, `project-card-leader`, `project-card-members`.

The filters are a bar of chips above the list (`components/Project/ProjectFilterBar.tsx`), a group named "Filtros": "Ordenar: <campo> ↓/↑", then "Universidad", "Regional", "Departamento", "Intereses", "Tipo" and "Más filtros" ("Descontinuados" and "Creados desde"). Each chip opens a menu (a popover for "Más filtros"); a choice applies at once through the URL parameters (`sortBy`, `order`, `university`, `facility`, `department`, `interest`, `type`, `isDown`, `dateFrom`), so shared links and the card's interest tags show as applied chips. Changing or removing the university also drops the regional and the department, and changing the regional drops the department. Applied chips are filled and show a value or a count ("Universidad: UTN", "Intereses · 2", "Más filtros · 1"). "Limpiar filtros" clears the bar's filters, keeping the search and the sort. Below the `sm` breakpoint (576 px) the bar is one scrolling row: a "Filtros" chip that opens a bottom sheet with every filter as a field (`ProjectFilterContent.tsx`), and one "Quitar filtro …" chip per applied filter. The sheet calls its clear button "Limpiar". When filters or a search match nothing, the list shows "No hay proyectos con esos filtros" with a "Limpiar filtros" button that also clears the search. Test ids: `project-filter-bar`, and `project-filter-chip` on each chip.

## Project page

`/projects/[id]` (`components/Project/ProjectDetails.tsx`) starts with an editorial header on the page (no card, a bottom hairline): a breadcrumb (`nav` "Ruta": "Proyectos › <institution abbr> · <facility abbr>", the first item links to `/projects`), the name as the `h1`, a meta line (type, "Descontinuado" when down, the first department with `+N`, institution · facility, "N miembros", "desde <year>"), the interests as links to the list filtered by each, and one row of actions: the join control and the favorite on the left; "Exportar a PDF" (the download link itself, with the `button` role; visible text "Exportar PDF", shortened to "PDF" at widths up to 36em), and for the leader and admins "Editar" and "Eliminar" on the right. "Eliminar" asks in a dialog ("Eliminar proyecto", "Cancelar" / "Eliminar"; Escape and a click outside close it). Then come the project's posts (`components/Post/PostFeed.tsx`, from `GET /projects/:id/posts`, 10 at a time; non-members and visitors see an info notice, `role="note"`, with "Solicitar inscripción" when the signed-in viewer can request to join, or "Iniciar sesión" for visitors), and a 340 px side column with "Acerca del proyecto" (`ProjectAbout.tsx`: description, then "Creado el", "Finaliza el", "Web", "Departamento", "Idioma") and the "Miembros N" tab, plus "Solicitudes N" and "Invitaciones" for the leader and admins (`ProjectTeamTabs.tsx`; `?activeTab=` selects an available tab). Member rows show the initials, the name, the role and the department; requests show the requester, their message as plain text, and "Ver solicitud", "Rechazar" and "Aceptar". At widths up to the `lg` breakpoint (992 px) the two side cards open in drawers from the "Acerca del proyecto" and "Miembros N" buttons; a link with `?activeTab=` opens the Miembros drawer. While loading, the page shows a skeleton of the header and two posts; a 404 (also on a refetch) shows the empty state "No se encontró el proyecto" with "Ver proyectos", and any other error the error state "No se pudo cargar el proyecto" with "Reintentar". With "Solicitar inscripción" in both the header and the feed notice, scope that button to `project-detail-actions`. Test ids: `project-detail-header`, `project-detail-meta`, `project-detail-actions`, `project-detail-skeleton`, `empty-state`, `error-state`; `project-about-facts` and its rows `project-about-fact-created`, `project-about-fact-end`, `project-about-fact-web`, `project-about-fact-department`, `project-about-fact-language`; `project-member`, `enrollment-request-card`; `post-card` and its `post-card-*` parts, `post-list-empty`, `post-list-loading` and its `post-list-loading-card`s.

A post with comments shows a `post-card-comment-count` button with `aria-expanded` ("1 comentario" or "N comentarios"). Without comments, members see a "Comentar" button and other viewers see "Sin comentarios" (plain text when the thread is closed). The button opens the post's comments (`components/Post/PostComments.tsx`, from `GET /projects/:id/posts/:postId/comments`), oldest first. Members write comments in the "Comentario" field: Enter sends and Shift+Enter adds a line, except on touch screens, where Enter adds a line and the "Comentar" button sends. The author deletes their own comments ("Eliminar comentario"), and the project's leader and admins delete any. Test ids: `comment-list`, `comment-list-loading`, `comment-item` and its `comment-item-author`, `comment-item-body`, `comment-item-delete`; `comment-form`. With the thread open on a post without comments, a member sees two "Comentar" buttons: the toggle is `post-card-comment-count`, and the submit is inside `comment-form`.

## UI automation notes

The UI is automated by a separate Playwright framework, so the DOM is part of the contract (accessible names, `data-testid`s, UI texts).

- Since Mantine 9, the input of every `Select` and `MultiSelect` has the ARIA role `combobox` (it was `textbox`); accessible names are unchanged. Use `getByRole('combobox', { name })`. Date inputs are still `textbox`. The affected inputs are listed in [Universiteams-QA-Automation#40](https://github.com/JAcciarri/Universiteams-QA-Automation/issues/40).
- The app is in light mode by default, whatever the system setting. Dark is only used when the user picks it (the "Modo oscuro" button of the header for visitors, "Apariencia" in the account menu for logged-in users, or `mod+J`); the choice is saved in `localStorage` under `mantine-color-scheme`. A browser with no saved choice therefore renders the light theme (page background `#F7F4EE`).

## Top bar

The top bar (`components/Layout/Header/`) shows the logo link (to `/`), the search and, at the right end, the account area (`AccountMenu.tsx`). A logged-in user gets a "Cuenta de <name>" button (initials and name) that opens a menu: "Editar Perfil", "Apariencia" (Claro / Oscuro, applied and saved at once) and "Cerrar Sesión". A visitor gets "Iniciar Sesión", "Crear cuenta" and a "Modo oscuro" on/off button (`aria-pressed`). The sidebar no longer has the user card or the login link. Below the `sm` breakpoint (576 px) the bar shows the menu button ("Abrir menú"), the logo, a "Buscar" button that opens the search at full width ("Cerrar búsqueda" or Escape closes it; what was typed is kept) and the avatar alone, or for a visitor the "Modo oscuro" button and "Iniciar Sesión". Pages without navigation show only the logo.

## Sidebar

The sidebar (`components/Layout/Navbar/`) is a `nav` landmark named "Principal", 220 px wide, with the links in groups under small uppercase headings (`h2`): "Mi espacio" (Mis Proyectos, Mis Solicitudes, Proyectos Favoritos; logged-in users), "Explorar" (Catálogo UTN, Proyectos, and Usuarios for logged-in users), "Catálogo" (Instituciones, Regionales, Departamentos; admins only) and "Información" (Sobre Nosotros, Ayuda). The groups and their links are defined in `navigation.ts`. The current link has `aria-current="page"`: it matches the path, or a page under it (a project's page marks "Proyectos"), and the `requestState` and `isFavorite` filters; search and sort don't count. Test ids: `navbar-group` on each group, `navbar-item` on each link.

Below the `sm` breakpoint (576 px) the sidebar isn't rendered: "Abrir menú" in the top bar opens it as a drawer from the left (a dialog named "Menú", with the logo and "Cerrar menú"). It closes on "Cerrar menú", Escape, a click on the dimmed area, following a link, or when the screen grows to the desktop width; the focus stays in it while open and returns to "Abrir menú".

## Technologies used

### Frontend

| Name                              | How it contributes to the project              |
| :-------------------------------- | :--------------------------------------------- |
| :necktie: TypeScript              | Programming language that builds on JavaScript |
| :rocket: Next.js                  | Fullstack framework for React.js               |
| :basket: Mantine                  | Really cool component library                  |
| :bone: HTML5 & CSS3               | The basics for the web!                        |
| :art: Sass CSS                    | Simple stylization                             |
| :framed_picture: Tabler Icons     | Icons Mantine-compatible                       |
| :card_index: React-PDF            | Make customizable PDF reports                  |
| :paintbrush: Prettier             | Nice code formatter                            |
| :triangular_ruler: ESLint         | Complete linter with strict rules              |
| :guide_dog: Husky                 | Git hooks to assure quality commits            |
| :test_tube: Jest                  | Easy unit testing                              |
| :package: TurboPack               | JavaScript very fast bundler                   |
| :page_with_curl: GitHub Actions   | CI/CD automation                               |
| :arrow_up_small: Deploy in Vercel | Deployment is very important!                  |
| :cloud: Terraform                 | The Vercel project as code                     |

### Backend

| Name                               | How it contributes to the project                             |
| :--------------------------------- | :------------------------------------------------------------ |
| :necktie: TypeScript               | Programming language that builds on JavaScript                |
| :green_book: Node.js               | JavaScript runtime built on V8 JavaScript engine              |
| :cat: Nest.js                      | Framework for building efficient, scalable Node.js web apps   |
| :world_map: TypeORM                | Object-relational mapping (ORM) tool for Node.js              |
| :card_file_box: PostgreSQL         | Open-source relational database management system (RDBMS)     |
| :floppy_disk: JSON Web Token (JWT) | Compact and self-contained way for securely transmitting info |
| :paintbrush: Prettier              | Nice code formatter                                           |
| :triangular_ruler: ESLint          | Complete linter with strict rules                             |
| :test_tube: Jest                   | Easy unit testing                                             |
| :alembic: Supertest                | High-level HTTP abstraction for E2E integration testing       |
| :open_book: Swagger                | Interactive, machine and human-readable API documentation     |
| :gear: Traefik                     | HTTP reverse proxy and load balancer                          |
| :whale: Docker                     | Separates the app from the infrastructure with containers     |
| :cloud: Terraform                  | Infrastructure as code tool to manage the infra in any cloud  |
| :bar_chart: Grafana Cloud          | Dashboards and alerts for logs and metrics shipped by Grafana Alloy |
| :cloud: Oracle Cloud (OCI)         | Ampere A1 VM that hosts the production API                     |

## Authors

| Name                         | GitHub Account                          |
| :--------------------------- | :-------------------------------------- |
| :octocat: Alejandro Recalde  | :link: https://github.com/alereca       |
| :octocat: Nicolás Antonelli  | :link: https://github.com/NicoAntonelli |
| :octocat: Joshua Acciarri    | :link: https://github.com/JAcciarri     |
