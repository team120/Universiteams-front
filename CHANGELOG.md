# Changelog

All notable changes to this project will be documented in this file.

## [v1.0.0] - 2026-12-08

The frontend's first tagged release. It's hosted on Vercel at [www.universiteams.com](https://www.universiteams.com), and from now on CD deploys each stable release tag (`vX.Y.Z`); a prerelease tag such as `v1.1.0-rc.1` doesn't deploy. This entry lists the changes since September 2024, when the API's v1.8.1 was released.

### Features

- Grouped sidebar navigation and mobile drawer (#300)
- Switch the design system to the Cómoda density (#298)
- Top bar with the account menu: profile, appearance and log out (#296)
- Development-only style guide page for the design system (#295)
- Flat SVG logo, favicons and splash screen (#294)
- Component styles and shared empty and error states (#293)
- Editorial colors, fonts and sizes, light by default (#292)
- X-style relative dates on posts, with the full date and time on hover (#273)
- Comments under each post in the project feed (#270)
- Members write and delete posts in the project feed (#267)
- Project page layout with the posts feed first (#266)
- Enrollment invitations (#205)
- Add test ids to join request cards (#242)
- Add test ids to the project header and member cards (#239)
- Accessible names for the pagination's previous and next buttons (#238)
- Add test ids to the project card (#210)

### Fixes

- Spread `mantineHtmlProps` on `<html>` to stop the hydration mismatch (#301)
- Fill the project edit form when it's opened directly or refreshed (#277)
- Send the project's end date as the picked calendar day (#275)
- Refresh the tab counts after approving or rejecting a request (#274)
- Key affiliation lists by research department (#272)
- Keep the text alignment when loading saved descriptions (#269)
- The search box follows the URL's search after navigation (#243)
- Show an error when the user search request fails (#241)
- Render the project PDF without a description (#240)
- Don't retry 4xx responses (#237)
- Keep the URL's search when opening a search link (#235)
- Show an error when the project search request fails (#233)
- Add the missing accent in the reject notification (#232)
- Say no projects were found for an empty project list (#231)
- Redirect a logged-in user from login to their profile (#211)
- Clear the search bar when moving to another menu item or a details view

### Infrastructure

- Deploy to Vercel, managed with Terraform (#303)
- Proxy the API through the Next.js dev server (#212)

### Maintenance

- Upgrade Mantine 7 to 9 and Tiptap 2 to 3 (#264)
- Upgrade Next 14 to 16 and React 18 to 19, with ESLint 9 and Prettier 3 (#263)
- Replace mantine-react-table with TanStack Table and Mantine Table (#262)
- Prepare the upgrades on React 18: Node 24, unused packages removed, minor updates, RTL 16 and react-pdf 4 (#261)
- Pause Dependabot version-update PRs until the Phase 4 upgrades (#228)
- Make static checks read-only in CI and update retired actions (#197)
- Ask Codex for exhaustive single-pass reviews (#203)
- Add AGENTS.md with review guidelines (#201)
- Document the env setup and rename the env example file (#199)
