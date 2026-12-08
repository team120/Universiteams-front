# Universiteams-front
Pro Scientific Dissemination &amp; Volunteering

## Getting started

### Nodejs

Clone this repository, then open it with a code editor and execute the command `npm install`.

> If the dependencies are not installed with the above command, you must install [Node.js](https://nodejs.org/es/) 24 (LTS) on your machine. `.nvmrc` pins the version.

### Make

Only in case you happen to use Windows install [Chocolatey package manager](https://chocolatey.org/install)
Then install Make with the following command:

```bash
$ choco install make
```

## Fonts

Inter and Source Serif 4 are self-hosted with `next/font/google` (`src/app/fonts.ts`). `next build` and `next dev` download them from Google Fonts at build time, so the build needs network access; at runtime nothing is requested from Google.

## Component styles

The design system's component defaults live in `src/app/themeComponents.ts` (sizes, variants, fields, badges, tabs, tables, menus, modals, notifications, `Paper` and `Card`) and `styles/components/_mantine.scss` (focus ring, hover, field error icon). They apply to every Mantine component, so don't restyle them per use.

- Controls are compact: 32 px high by default, 26 px for `size="xs"` and 38 px for `size="lg"`, with 13 px text.
- `Badge` is an outlined, uppercase, muted badge by default (`variant="outline"`, `color="gray"`).
- `Paper` and `Card` are a surface with a 1 px border, radius lg and no shadow.
- `components/Common/EmptyState` and `ErrorState` are the shared empty and error states (`data-testid` `empty-state` and `error-state`). `ErrorState` shows "Algo salió mal" and a "Reintentar" button that calls `onRetry`.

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
| `NEXT_PUBLIC_CONTACT`      | Contact email shown in the Help and About pages |

Locally, the browser only talks to `http://localhost:3000`: the dev server forwards `/api/*` to the backend. The login cookies are then first-party, which WebKit (Safari) requires. The backend's dev env must use `SAME_SITE_POLICY=lax` and `SECURE_COOKIE=false` with this setup (see the backend README). If the dev server runs on another port, change the port in `NEXT_PUBLIC_BACKEND_HOST` too, or the API is a different origin again and login breaks in Safari.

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

`next-env.d.ts` isn't committed: Next.js generates it, along with the route types in `.next/types`. `next dev`, `next build` and `next typegen` all write it, so `npm run typecheck` works on a fresh clone. A plain `npx tsc --noEmit` only works once one of them has run.

## Deployment

Production is [www.universiteams.com](https://www.universiteams.com), on Vercel; `universiteams.com` redirects there. Terraform manages the Vercel project, in [`terraform/`](terraform/README.md), whose runbook covers the setup.

- **Production** deploys only from a stable release tag (`vX.Y.Z`), which merging the release PR creates: CD (`.github/workflows/cd.yml`) builds and deploys it. A merge to `main` doesn't deploy.
- **Rolling back:** run CD by hand on the previous tag.
- **Previews:** each pull request gets one, behind a Vercel login. Previews proxy `/api` to the production API, so what you do there changes production data.

## Repository edit

The repository's root path is `src/app/layout.tsx`.

Each new component must be created inside the `components` folder. These are server-side rendered when they are called on any of the pages. Suppose we have a component called "Dropdown", it will be rendered on a page that contains the `<Dropdown />` tag.

## Documentation about Next.js

Important and interesting documentation of Next.js can be consulted at:

-   [Nextjs.org/docs](https://nextjs.org/docs) - Features and functionalities of Next.js
-   [Nextjs.org/learn](https://nextjs.org/learn) - Interactive tutorial about Next.js

## Dependencies

Dependabot version-update PRs are paused (`open-pull-requests-limit: 0` in `.github/dependabot.yml`) until the planned dependency upgrades, which go one major version per PR. To turn them back on, remove that line. Dependabot alerts are a repository setting and are not affected.

## Admin tables

The institutions, facilities and departments admin pages (admin users only) share `components/Common/AdminTable/AdminTable.tsx`, built on TanStack Table and Mantine `Table`. It supports sorting (click a column header), a global search box, client-side pagination (10 rows per page, kept across refreshes), and create and edit forms in modals with row delete actions. It has no column filters, column pinning, density toggle or rows-per-page selector. Rows and cells carry `data-testid`s (`admin-table-row`, `admin-table-cell-<column>`, `admin-table-header-<column>`, ...) for the Playwright suite.

## Projects list

`/projects` lists the projects as a `ul` (`role="list"`) of cards (`components/Project/ProjectItem.tsx`), 16 px apart (12 px below the `sm` breakpoint of the CSS, 48em). Each card shows the name as an `h2` whose link goes to the project, then a meta line (type, "Descontinuado" for a discontinued project, the first department with `+N` for the others, institution · facility, "desde <year>"), the summary clamped to two lines, and the interests as tags. The title link is stretched over the card, so a click anywhere on the card opens the project. The controls inside the card keep their own action: an interest tag filters the list by that interest, and the requests pill ("N solicitudes", for the project's leader and admins) opens the Solicitudes tab. The department and the leader are plain text; their filters are in the filter bar. The leader shows as "Líder <name> · +N", or "N personas" when the project has no leader. Below the `sm` breakpoint the actions move below the card's content.

The join control (`components/Enrollment/Request/EnrollmentButtonRequest.tsx`, also on the project page) says the user's state in words: "Solicitar inscripción"; "Solicitud pendiente", "Eres miembro" or "Eres líder", and "Invitación recibida", each with a menu of options; "Has sido rechazado" and "Has sido expulsado", which open their message. The favorite is one button with the heart and the count ("Guardar en marcadores", `aria-pressed`). Test ids: `project-card` and its `project-card-title` (the link), `project-card-meta`, `project-card-summary`, `project-card-leader`, `project-card-members`.

The filters are a bar of chips above the list (`components/Project/ProjectFilterBar.tsx`), a group named "Filtros": "Ordenar: <campo> ↓/↑", then "Universidad", "Regional", "Departamento", "Intereses", "Tipo" and "Más filtros" ("Descontinuados" and "Creados desde"). Each chip opens a menu (a popover for "Más filtros"); a choice applies at once through the URL parameters (`sortBy`, `order`, `university`, `facility`, `department`, `interest`, `type`, `isDown`, `dateFrom`), so shared links and the card's interest tags show as applied chips. Changing or removing the university also drops the regional and the department, and changing the regional drops the department. An applied chip is filled and shows its value ("Universidad: UTN", "Intereses · 2"), and "Limpiar filtros" clears them all, keeping the search and the sort. Below the `sm` breakpoint (576 px) the bar is one scrolling row: a "Filtros" chip that opens a bottom sheet with every filter as a field (`ProjectFilterContent.tsx`), and one "Quitar filtro …" chip per applied filter. When filters or a search match nothing, the list shows "No hay proyectos con esos filtros" with a "Limpiar filtros" button that also clears the search. Test ids: `project-filter-bar`, and `project-filter-chip` on each chip.

## Project page

`/projects/[id]` (`components/Project/ProjectDetails.tsx`) starts with an editorial header on the page (no card, a bottom hairline): a breadcrumb (`nav` "Ruta": "Proyectos › <institution abbr> · <facility abbr>", the first item links to `/projects`), the name as the `h1`, a meta line (type, "Descontinuado" when down, the first department with `+N`, institution · facility, "N miembros", "desde <year>"), the interests as links to the list filtered by each, and one row of actions: the join control and the favorite on the left; "Exportar a PDF" (the download link itself, with the `button` role; visible text "PDF" below 576 px), and for the leader and admins "Editar" and "Eliminar" on the right. "Eliminar" asks in a dialog ("Eliminar proyecto", "Cancelar" / "Eliminar"; Escape and a click outside close it). Then come the project's posts (`components/Post/PostFeed.tsx`, from `GET /projects/:id/posts`, 10 at a time; non-members and visitors see an info notice, `role="note"`, with "Solicitar inscripción" or "Iniciar sesión"), and a 340 px side column with "Acerca del proyecto" (`ProjectAbout.tsx`: description, then "Creado el", "Finaliza el", "Web", "Departamento", "Idioma") and the "Miembros N" / "Solicitudes N" / "Invitaciones" tabs (`ProjectTeamTabs.tsx`; `?activeTab=` selects one). Member rows show the initials, the name, the role and the department; requests show the requester, their message as plain text, and "Ver solicitud", "Rechazar" and "Aceptar". Below the `lg` breakpoint (992 px) the two side cards open in drawers from the "Acerca del proyecto" and "Miembros N" buttons; a link with `?activeTab=` opens the Miembros drawer. While loading, the page shows a skeleton of the header and two posts; a 404 (also on a refetch) shows the empty state "No se encontró el proyecto" with "Ver proyectos", and any other error the error state "No se pudo cargar el proyecto" with "Reintentar". With "Solicitar inscripción" in both the header and the feed notice, scope that button to `project-detail-actions`. Test ids: `project-detail-header`, `project-detail-meta`, `project-detail-actions`, `project-detail-skeleton`, `empty-state`, `error-state`; `project-about-facts` and its rows `project-about-fact-created`, `project-about-fact-end`, `project-about-fact-web`, `project-about-fact-department`, `project-about-fact-language`; `project-member`, `enrollment-request-card`; `post-card` and its `post-card-*` parts, `post-list-empty`, `post-list-loading` and its `post-list-loading-card`s.

Each post's `post-card-comment-count` is a button with `aria-expanded` ("N comentarios", or "Comentar" for members on a post without comments; for everyone else a post without comments shows the text "Sin comentarios"). It opens the post's comments (`components/Post/PostComments.tsx`, from `GET /projects/:id/posts/:postId/comments`), oldest first. Members write comments in the "Comentario" field: Enter sends and Shift+Enter adds a line, except on touch screens, where Enter adds a line and the "Comentar" button sends. The author deletes their own comments ("Eliminar comentario"), and the project's leader and admins delete any. Test ids: `comment-list`, `comment-list-loading`, `comment-item` and its `comment-item-author`, `comment-item-body`, `comment-item-delete`; `comment-form`. With the thread open on a post without comments, a member sees two "Comentar" buttons: the toggle is `post-card-comment-count`, and the submit is inside `comment-form`.

## UI automation notes

The UI is automated by a separate Playwright framework, so the DOM is part of the contract (accessible names, `data-testid`s, UI texts).

- Since Mantine 9, the input of every `Select` and `MultiSelect` has the ARIA role `combobox` (it was `textbox`); accessible names are unchanged. Use `getByRole('combobox', { name })`. Date inputs are still `textbox`. The affected inputs are listed in [Universiteams-QA-Automation#40](https://github.com/JAcciarri/Universiteams-QA-Automation/issues/40).
- The app is in light mode by default, whatever the system setting. Dark is only used when the user picks it (the "Modo oscuro" button of the header for visitors, "Apariencia" in the account menu for logged-in users, or `mod+J`); the choice is saved in `localStorage` under `mantine-color-scheme`. A browser with no saved choice therefore renders the light theme (page background `#F7F4EE`).

## Top bar

The top bar (`components/Layout/Header/`) shows the logo link (to `/`), the search and, at the right end, the account area (`AccountMenu.tsx`). A logged-in user gets a "Cuenta de <name>" button (initials and name) that opens a menu: "Editar Perfil", "Apariencia" (Claro / Oscuro, applied and saved at once) and "Cerrar Sesión". A visitor gets "Iniciar Sesión", "Crear cuenta" and a "Modo oscuro" on/off button (`aria-pressed`). The sidebar no longer has the user card or the login link. Below the `sm` breakpoint (576 px) the bar shows the menu button ("Abrir menú"), the logo, a "Buscar" button that opens the search at full width ("Cerrar búsqueda" or Escape closes it; what was typed is kept) and the avatar alone, or for a visitor the "Modo oscuro" button and "Iniciar Sesión". Pages without navigation show only the logo.

## Sidebar

The sidebar (`components/Layout/Navbar/`) is a `nav` landmark named "Principal", 220 px wide, with the links in groups under small uppercase headings (`h2`): "Mi espacio" (Mis Proyectos, Mis Solicitudes, Proyectos Favoritos; logged-in users), "Explorar" (Proyectos, and Usuarios for logged-in users), "Catálogo" (Instituciones, Regionales, Departamentos; admins only) and "Información" (Sobre Nosotros, Ayuda). The groups and their links are defined in `navigation.ts`. The current link has `aria-current="page"`: it matches the path, or a page under it (a project's page marks "Proyectos"), and the `requestState` and `isFavorite` filters; search and sort don't count. Test ids: `navbar-group` on each group, `navbar-item` on each link.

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
| :airplane: New Relic               | Monitor and analyze deployments                               |
| :droplet: DigitalOcean Droplet     | Deploy in scalable cloud virtual machines                     |

## Authors

| Name                         | GitHub Account                          |
| :--------------------------- | :-------------------------------------- |
| :octocat: Alejandro Recalde  | :link: https://github.com/alereca       |
| :octocat: Nicolás Antonelli  | :link: https://github.com/NicoAntonelli |
| :octocat: Joshua Acciarri    | :link: https://github.com/JAcciarri     |
