# TeamTrack production checklist

## Before deployment

1. Copy `.env.example` to `.env.local` and fill its Firebase Web App values from Firebase Console.
2. Back up Firestore: authenticate with a service account and run `node scripts/backup-firestore.mjs`. Keep the generated `backups/` file outside source control.
3. Bootstrap the first Super Admin with the Firebase Console/Admin SDK, then set `users/{uid}.globalRole` to `super_admin`. The security rules deliberately prevent a browser from self-promoting.
4. Install Cloud Function dependencies: `cd functions && npm install`.

## Deploy

```powershell
npm ci
npm run build
firebase use teamtrack-1bfdb
firebase deploy --only firestore:rules,firestore:indexes,storage,functions,hosting
```

To update every Super Admin display name after the function is deployed, use the Admin panel integration or run the callable from the app. The offline script is an alternative after installing `firebase-admin` in the script runtime:

```powershell
node scripts/update-super-admin-name.mjs "Your Full Name"
```

## Verification

- Sign up as a member, then confirm a `users/{uid}` document is created.
- In two browsers signed into the same team, add a member and send a chat message; the dashboard/member list/chat should update without a refresh.
- Send more than 50 messages in one channel and confirm Chat loads the newest 50.
- As a Super Admin, delete a non-self user and confirm their Auth account, profile, notifications, messages, logs, submissions, and task assignments are removed/updated.
- Confirm a member cannot open `/admin`, change their own role, or read another team's data.
- Test avatar upload below 5 MB and team file upload below 25 MB.

## Common problems

- **Missing Firebase configuration**: create `.env.local` from `.env.example`, then restart Vite.
- **`permission-denied`**: ensure the authenticated user has a profile document and valid `teamMemberships`; deploy the latest rules.
- **Index required**: open the Firestore console link in the error and create the suggested composite index, then add it to `firestore.indexes.json`.
- **Callable function not found**: run `cd functions; npm install; npm run build`, then deploy Functions in the same Firebase project.
- **Google sign-in rejected**: add the hosting domain and localhost to Authentication → Settings → Authorized domains.
