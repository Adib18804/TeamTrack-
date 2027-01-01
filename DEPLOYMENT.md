# TeamTracks — Production Deployment Guide (Free Tier)

This repository is production-ready for the **100% free-tier stack**:

| Layer | Provider | Free Tier Highlights |
| --- | --- | --- |
| **Frontend Hosting** | **Cloudflare Pages** | Unlimited static bandwidth, global CDN, free SSL, automatic GitHub deploys |
| **Backend API** | **Render** (`backend/`) | Express + TypeScript API, JWT verification, invite codes, leader-only approvals, metadata-only admin stats |
| **Database + Auth + Storage + Realtime** | **Supabase** (`supabase/schema.sql`) | 500 MB PostgreSQL with strict RLS, 50k MAU Auth (Email + Google OAuth), 1 GB File Storage, Realtime WebSockets |

> **Security & Privacy Guarantee:** Row Level Security (`supabase/schema.sql`) enforces strict team isolation and **Zero Super Admin Visibility**. Platform owners can only view aggregate metadata counts (`/api/admin/overview`) and cannot access internal team chats, threads, decisions, or uploaded files.

---

## Step 1: Set up Supabase (Database, Auth, Realtime, Storage)

1. Go to [supabase.com](https://supabase.com) and create a new project (Free plan).
2. Open **SQL Editor → New Query**.
3. Copy and paste the entire contents of [`supabase/schema.sql`](./supabase/schema.sql) and click **Run**.
   - This creates all tables, indexes, triggers, strict RLS policies, Realtime publication, and the private `team-attachments` storage bucket (10 MB limit).
4. Go to **Project Settings → API** and copy:
   - `Project URL` → `SUPABASE_URL` / `VITE_SUPABASE_URL`
   - `anon public` key → `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY`
   - `service_role secret` key → `SUPABASE_SERVICE_ROLE_KEY` (**Render only! Never put this in Cloudflare Pages or Git!**)
5. Optional (Google Sign-In):
   - Go to **Authentication → Providers → Google** and enable it using your Google Cloud OAuth Client ID & Secret.
   - Add your Cloudflare Pages domain (`https://<your-project>.pages.dev`) under **Authentication → URL Configuration → Site URL & Redirect URLs**.

---

## Step 2: Deploy the Backend API on Render

1. Go to [render.com](https://render.com) and sign in with GitHub.
2. Click **New → Blueprint** (or **New → Web Service**) and select `Adib18804/TeamTrack-`.
   - Render will automatically detect [`render.yaml`](./render.yaml) (`rootDir: backend`, `buildCommand: npm ci && npm run build`, `startCommand: npm start`, `healthCheckPath: /health`).
3. Set these **Environment Variables** in Render:
   - `SUPABASE_URL` = your Supabase Project URL
   - `SUPABASE_ANON_KEY` = your Supabase `anon public` key
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase `service_role` secret key
   - `ALLOWED_ORIGINS` = `https://<your-project>.pages.dev,http://localhost:5173`
   - `SUPER_ADMIN_EMAILS` = your owner email (comma-separated if multiple)
4. Deploy and copy your live API URL (e.g. `https://teamtracks-api.onrender.com`).
5. Verify health check: open `https://teamtracks-api.onrender.com/health` → should return `{ "status": "ok" }`.

---

## Step 3: Deploy the Frontend on Cloudflare Pages

1. Go to [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Select `Adib18804/TeamTrack-` (`main` branch).
3. Configure build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add **Environment Variables** (Production & Preview):
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase `anon public` key
   - `VITE_API_URL` = your Render API URL (e.g. `https://teamtracks-api.onrender.com`)
   - `VITE_DEMO_MODE` = `false`
5. Click **Save and Deploy**.
   - [`public/_redirects`](./public/_redirects) handles React Router SPA fallback.
   - [`public/_headers`](./public/_headers) adds production HTTP security headers.
6. After Cloudflare assigns your `https://<your-project>.pages.dev` URL:
   - Add that exact URL to **Render → `ALLOWED_ORIGINS`**.
   - Add that exact URL to **Supabase → Authentication → URL Configuration → Redirect URLs**.

---

## Local Development

```powershell
# Frontend
cp .env.example .env.local
npm install
npm run dev

# Backend (separate terminal)
cd backend
cp .env.example .env
npm install
npm run dev
```

---

## Important Free-Tier Notes

- **Render Free Tier:** Sleeps after 15 min of inactivity; first request wakes it up in ~30–60s.
- **Supabase Free Tier:** Pauses after 7 days of zero database activity; 1-click resume in Supabase Dashboard.
- **Never commit secrets:** `.env`, `.env.local`, `backend/.env`, and service role keys are all gitignored.
