# Task A: Firebase cleanup deliverables

## Files

- `scripts/cleanup-firestore.mjs` implements a dry-run-first Admin SDK cleanup. It requires exactly one `users` profile with `globalRole: "super_admin"`, confirms that profile UID exists in Firebase Auth, lists deletion counts, then recursively deletes the listed Firestore collections/subcollections and all other user profiles and Auth accounts. It preserves the matching Super Admin profile and Auth account. Actual deletion requires both `--apply` and `--confirm-project=teamtrack-1bfdb` (or the configured project ID).
- `scripts/CLEANUP_INSTRUCTIONS.md` documents native Firestore export, Auth backup precautions, automated and manual Console cleanup, verification, and recovery caveats.
- `.gitignore` excludes service-account key files and local `backups/` output.
- `package.json` provides `cleanup:dry-run` and guarded `cleanup:apply` commands.

## Commands

```powershell
node scripts/cleanup-firestore.mjs
node scripts/cleanup-firestore.mjs --apply --confirm-project=teamtrack-1bfdb
```

The first command is read-only. Complete and verify a native Firestore export and record the Auth user list before running the second command. Firestore and Auth cleanup is not transactional. The script does not modify Cloud Storage.

## Verification status

`node --check scripts/cleanup-firestore.mjs` passed. The cleanup itself was not run against Firebase; no Firebase credentials or remote state were accessed.
