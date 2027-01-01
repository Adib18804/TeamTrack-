# Task C: Demo seed cleanup

`src/lib/demoData.ts` retains one placeholder Super Admin profile for local demo use and seeds the teams, projects, tasks, resources, daily logs, channels, messages, contests, research, notifications, invites, domains, topics, and subtopics as empty arrays. It contains no prebuilt Alex Morgan, Jordan Lee, or Casey Kim users. Set `VITE_DEMO_ADMIN_EMAIL` in local demo configuration; no demo email or password is embedded in TypeScript. Demo mode accepts any six-character-or-longer password for that placeholder profile and must never be used in production.

`src/lib/dataService.ts` exports `resetDemoMode()`, which removes the demo store and current demo user/team selection from localStorage and clears the in-memory cache. To reset, call that function in the browser console through the local module workflow, or in DevTools → Application → Local Storage remove `teamtrack-demo-store-v1`, `teamtrack_current_user`, and `teamtrack_current_team`, then reload. Avoid `localStorage.clear()` if you want to retain unrelated app preferences.

The old placeholder user rows in the Learning Progress and Activity screens were replaced with empty states so they cannot be mistaken for real team members or activity.
