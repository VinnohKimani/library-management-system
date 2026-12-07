# Deployment Guide — Library Management System

This document details how the **Library Management System** (`api/` + `client/` + PostgreSQL) is deployed to production and documents all configuration challenges resolved during deployment.

---

## Production Architecture

| Component | Platform | Root Directory | Live URL |
| :--- | :--- | :--- | :--- |
| **Database** | Neon PostgreSQL (`eu-central-1` / Frankfurt) | N/A | Managed Postgres (`neondb`) |
| **Backend API** | Render (Node Web Service) | `api` | https://library-management-api-0wu7.onrender.com |
| **Frontend SPA** | Vercel (Vite Static Build) | `client` | https://library-management-system-blue-two.vercel.app |

---

## 1. Database Setup (Neon PostgreSQL)

1. Created a PostgreSQL project (`library-management-system`) in Neon (`AWS Europe Central 1 - Frankfurt`).
2. Retrieved both connection strings from the Neon **Connect** modal:
   - **Pooled connection string** (`-pooler`) → `DATABASE_URL`
   - **Direct connection string** (unpooled) → `DIRECT_URL` (required by Prisma migrations).
3. Applied all Prisma migrations and seeded initial data from `api/`:
   ```bash
   cd api
   DATABASE_URL="<NEON_POOLED_URL>" DIRECT_URL="<NEON_DIRECT_URL>" npx prisma migrate deploy
   DATABASE_URL="<NEON_POOLED_URL>" DIRECT_URL="<NEON_DIRECT_URL>" npm run prisma:seed
   ```
   This applied 3 migrations (`init_library_schema`, `add_auth_and_book_copies`, `add_borrow_and_booking_models`) and seeded 2 demo accounts (`librarian@plp.dev`, `patron@plp.dev`), 4 genres, 16 books, 6 study spaces, and sample book reviews.

---

## 2. Backend Deployment (`api/` on Render)

1. Created a **Web Service** on Render connected to `VinnohKimani/library-management-system` (`main` branch).
2. Configured service settings:
   - **Root Directory:** `api`
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build && npx prisma migrate deploy`
     - `npm run build` executes `prisma generate && tsc`, ensuring Prisma Client is generated for Render's Linux target before compiling TypeScript.
   - **Start Command:** `npm start` *(runs `node dist/src/main.js`)*
3. Configured Environment Variables on Render:
   - `DATABASE_URL` — Neon pooled connection URL
   - `DIRECT_URL` — Neon direct connection URL
   - `JWT_SECRET` — Strong random secret for signing/verifying JWTs
   - `NODE_VERSION` — `20`
   - `FRONTEND_URL` — `https://library-management-system-blue-two.vercel.app` *(exact origin without trailing slash)*
   - `GOOGLE_CLIENT_ID` — *(optional)* Google Cloud OAuth 2.0 Web Client ID for verifying Google Sign-In ID tokens on `POST /auth/google`

---

## 3. Frontend Deployment (`client/` on Vercel)

1. Imported `VinnohKimani/library-management-system` into Vercel.
2. Configured project settings:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Added SPA routing rewrites via `client/vercel.json` (and `client/public/_redirects` for Netlify compatibility) so refreshing deep links such as `/books/:id` or `/space-booking` routes back to `index.html` instead of returning a `404`.
4. Added Environment Variable:
   - `VITE_API_URL` (Type: **Config**) = `https://library-management-api-0wu7.onrender.com` *(no trailing slash)*
   - `VITE_GOOGLE_CLIENT_ID` (Type: **Config**, optional) = matching Google Cloud OAuth 2.0 Web Client ID for Google Sign-In button rendering (add your Vercel and `http://localhost:5173` origins under Authorized JavaScript origins in Google Cloud Console)
5. Triggered a fresh **Redeploy** after setting `VITE_API_URL` so Vite bundled the production API URL into `dist/`.

---

## 4. Issues Encountered & Resolutions

1. **Neon Vercel Organization Lock (`+ New project` Disabled):**
   - **Issue:** Neon initially defaulted to a Vercel-linked organization where `+ New project` is restricted to the Vercel Storage integration.
   - **Resolution:** Switched to the personal Neon organization (`vincentmachari...`), created the database in Frankfurt (`eu-central-1`) to match Render's region, and obtained both pooled and direct URLs.

2. **Vercel `VITE_API_URL` Secret Warning:**
   - **Issue:** Adding `VITE_API_URL` with type **Secret** triggered Vercel's warning: *"The `VITE_` prefix exposes this value to the browser. Remove the prefix, or change the variable to Config if it's safe to expose."*
   - **Resolution:** Changed the variable type from **Secret** to **Config** (since the backend API URL is intentionally public to the browser) and redeployed.

3. **Render Start Command & CORS Trailing Slash:**
   - **Issue:** Render defaults to `yarn start`, and entering `FRONTEND_URL` with a trailing slash (`https://...vercel.app/`) causes CORS mismatches because browsers send `Origin` without a trailing slash.
   - **Resolution:** Set Render's Start Command explicitly to `npm start` and stripped the trailing slash from `FRONTEND_URL` (`https://library-management-system-blue-two.vercel.app`).

4. **Missing `bcrypt` Native Binding During Local Seeding:**
   - **Issue:** Running `npm run prisma:seed` locally failed because npm blocked `bcrypt`'s post-install script (`bcrypt_lib.node` not found).
   - **Resolution:** Installed the native binding via `node-pre-gyp install --fallback-to-build` and pinned `NODE_VERSION=20` in Render so production installs prebuilt `bcrypt` binaries cleanly.

5. **SPA Deep-Link 404 on Client Refresh:**
   - **Issue:** Client-side React Router routes like `/books/:id` or `/admin` can return 404 on static hosts when refreshed directly.
   - **Resolution:** Added `client/vercel.json` (`rewrites` to `/index.html`) and `client/public/_redirects`.
