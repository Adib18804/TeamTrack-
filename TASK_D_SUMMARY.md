# Task D: Supplied logo integration

The provided `logo/logo.png` and `logo/favicon.ico` are copied into `public/logo/` so Vite serves them as `/logo/logo.png` and `/logo/favicon.ico`. The originals remain in place. Auth cards, the app sidebar, top bar, and loading screen now display the supplied PNG. White backing keeps its navy wordmark readable in dark theme; repeated logos above auth cards were removed.

`index.html` points to the supplied ICO and existing `/logo/manifest.json`. The manifest references only the ICO that exists; prior references to missing PNG icon sizes and missing Apple touch icon were removed. The app has no standalone landing page, so no route or layout was added.

Files: `index.html`, `public/logo/logo.png`, `public/logo/favicon.ico`, `public/logo/manifest.json`, `src/components/ProtectedRoute.tsx`, `src/components/layout/Sidebar.tsx`, `src/components/layout/TopBar.tsx`, `src/pages/auth/SignIn.tsx`, `src/pages/auth/SignUp.tsx`, `src/pages/auth/ResetPassword.tsx`.
