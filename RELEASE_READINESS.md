# TeamTracks release readiness

## Local verification

Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
The GitHub Actions verification workflow runs these checks for pull requests and pushes to main.
The automated tests currently cover weekly summary calculations. Browser preview checks cover workspace navigation, meeting notes, the notification dialog and local feed persistence.
Additional local checks cover the public directory preview, template-based club creation and event budget saving. The profile editor, club tools and other cloud-backed flows still need staging verification.

## Remaining release work

- Verify sign-in, first-workspace creation, switching workspaces, and realtime updates with real test accounts in a staging Firebase project.
- Verify cloud saves, support submissions and failure feedback in staging. Local preview does not exercise cloud persistence.
- Public club publishing, following, comments and matching currently use a local preview or are unavailable. Implement shared publishing and matching before advertising them as live features.
- The public `/explore` directory currently displays labeled sample content. Club recruitment forms are internal workspace records, and external applicant submissions and certificate generation remain unimplemented.
- University-specific templates, ECA synchronization, calendar and Notion import remain to be integrated. The available templates are general-purpose starters.
- The client/investor portal currently supports an in-app snapshot preview. Shared portal links are unavailable.
- Notification read state is stored on the current browser. Mentions currently match display names and the built-in channels.
- Platform settings and some workspace modules use whole-document updates. Concurrent editing and large histories need further work before high-volume use.
- Verify the actual subscription and billing workflow before offering paid plans.

No live deployment is performed by the verification workflow.
