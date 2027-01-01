# TeamTrack preview guide

## Run locally

```powershell
npm ci
npm run dev
```

Open the URL printed by Vite. This workspace contains a local UI preview. It does not connect to Firebase or implement account management. The original application source is needed to restore the production workflows.

## Verify

```powershell
npm run lint
npm run typecheck
npm run build
```

- Open Dashboard and navigate between workspace views.
- Create a task, mark it complete, and check the summary counts.
- Create a project and search for its title.
- Open Chat, send a local message, and reload the page.
- Check the theme toggle and narrow-screen navigation.
- Export the dashboard data as CSV or use Print / PDF.
- Use Backup on the dashboard to download a JSON copy of local preview items and chat messages.
- Verify the page in a second browser tab before relying on any multi-user behavior. The preview stores its data in the current browser only.

## Hosting preview

The existing hosting configuration serves `dist` and rewrites routes to `index.html`. To publish this preview to a separate temporary hosting channel, build first and use the Firebase CLI.

```powershell
npm run build
firebase hosting:channel:deploy ui-preview --project teamtrack-1bfdb
```

The command publishes the preview to a separate URL. Review it before any production release. The preview lacks the original Firebase integration and is unsuitable for replacing the live application.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `npm ci` reports a lock mismatch | Confirm the committed package and lock files belong to the same revision. |
| Blank page | Run the build and check the browser console for rendering errors. |
| Items disappear in another browser | Local preview data belongs to the browser where it was created. |
| Chat history appears empty | Check that the same browser profile and origin are being used. |
| Live site differs from preview | The live site uses a separate deployment. The preview has not been deployed. |

## Outstanding production work

The original source, actual Super Admin name, and production integration are unavailable in this workspace. Real-time Firestore synchronization, multi-user chat, presence, read receipts, notifications, audit logs, monitoring, and account management remain unverified or unimplemented. No production data was changed or backed up. The local backup function is in `src/lib/previewBackup.ts` and does not back up Firebase. The local CSV export covers workspace items only.
