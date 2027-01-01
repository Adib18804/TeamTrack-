# Task B: Google Sign-In profile creation

`src/contexts/AuthContext.tsx` checks `users/{uid}` before creating a profile. Existing profiles are left unchanged. A first Google sign-in creates a profile using the Firebase UID and Google name, email, and photo URL; the data service defaults its global role to `user` and initializes `teamMemberships` to `{}`. A missing Google email produces a handled sign-in error rather than a fabricated address.

`src/lib/dataService.ts` writes `createdAt` and `updatedAt` using Firestore `serverTimestamp()` for production profiles and normalizes Firestore Timestamp values when reading profiles. Demo mode retains its existing local ISO timestamp behavior.

Team memberships now use the map shape `{ [teamId]: role }` across rules, types, and app reads/writes. For existing Firestore profiles, `scripts/migrate-team-memberships.mjs` provides a dry-run-first migration; it changes only the `teamMemberships` field and drops legacy `joinedAt` values because the requested map stores roles only.

The sign-in and sign-up pages already display caught errors through the app toast pattern. No live Firebase sign-in was attempted during this local verification.
