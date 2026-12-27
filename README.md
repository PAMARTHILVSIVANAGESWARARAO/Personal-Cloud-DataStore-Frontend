# Personal Cloud DataStore

A minimalist full-stack cloud file dashboard built on top of the deployed Spring Boot **Personal Cloud DataStore** API (`https://personal-cloud-datastore.onrender.com`). It provides a desktop-inspired file workspace with live Base64 image previews, folder management, storage analytics, multi-theme customization, and single-admin server-side authentication.

## Key Features

- **Public Site & Split-Screen Login**
  - **Home**: Sweeping theme-gradient wave hero with an interactive **particles.js** constellation (`@tsparticles/engine` + `@tsparticles/slim`), a floating transparent-background PNG cloud server cutout (`cloud_hero_servers.png`), PNG storage architecture showcase (`about_architecture.png`), stack overview, and feature highlights.
  - **About**: Interactive SVG request pipeline diagram paired with cloud storage architecture imagery.
  - **Contact**: Minimalist workspace visual and client-side validated message form.
  - **Login**: Split-screen open-field admin sign-in (no inner card wrapper) with an organic wave seam and full-bleed aerial visual.
- **Dashboard & File Workspace**
  - **Live Base64 Previews**: Image cards automatically fetch, validate, and decode Base64 `dataUrl` thumbnails directly on the dashboard grid and list view, cached in Redux so the preview modal opens instantly.
  - **Full File Operations**: Drag-and-drop upload (up to 10 MB), category filtering (`img`, `pdf`, `music`, `video`, `other`), sorting, grid/list toggle, metadata editing, in-place file replacement, cross-folder move, delete, and global search.
  - **Folders Workflow**: Create, rename, resolve by exact label, copy Folder ID, and delete folders cleanly.
  - **Storage Analytics**: Theme-aware **Recharts** visualizations for file type distribution, files per folder, category volume, and datastore chunk footprint.
- **Design & Theming**
  - **12 Minimalist Themes**: Independent **Light / Dark** mode toggle paired with **6 accent colors** — Red, Orange, Blue, Green, Purple, and Gold — with matching gradients, subtle backdrops, charts, and particle palettes.
  - **Sharp Rectangular Controls**: Plain zero-border-radius buttons throughout the interface with a pinned **Logout** button at the bottom of the sidebar.
  - **Progress Bar Loaders**: DaisyUI progress bars used across all loading states.
  - **Framer Motion**: Smooth view transitions respecting `prefers-reduced-motion`.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, DaisyUI v5 |
| **State Management** | Redux Toolkit, React Redux |
| **Visuals & Motion** | Framer Motion, Recharts, `@tsparticles/engine` & `@tsparticles/slim`, Lucide Icons |
| **Backend Proxy** | Express (`server.ts`), `tsx`, `multer` (10 MB in-memory uploads), `dotenv` |
| **Upstream API** | Spring Boot Personal Cloud DataStore REST API |

## Environment Variables

Configure these in `.env` (or your hosting platform's Secrets panel; **never commit real credentials**):

| Variable | Description | Default |
| --- | --- | --- |
| `ADMIN_USERNAME` | Single admin username verified strictly on the server | *(required)* |
| `ADMIN_PASSWORD` | Single admin password verified strictly on the server | *(required)* |
| `SPRING_API_BASE_URL` | Upstream Spring Boot API origin | `https://personal-cloud-datastore.onrender.com` |
| `API_TIMEOUT_MS` | Upstream request timeout in milliseconds (`30000` = 30s for Render cold starts) | `30000` |
| `APP_URL` | Public URL where the app is hosted | *(optional)* |

> **Note:** When deployed in environments that inject Secrets into `process.env`, those values take precedence over a local `.env` file.

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Copy the environment template and configure ADMIN_USERNAME / ADMIN_PASSWORD
cp .env.example .env

# 3. Start the development server (Express + Vite on port 3000)
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Runs `tsx server.ts` with Express API proxy and Vite middleware on port `3000` |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Builds the production frontend bundle into `dist/` (and copies `src/assets/`) |
| `npm start` | Starts the production Express server (`node server.ts`) |
| `npm run clean` | Removes `dist/` and `server.js` |

## Security & Authentication

- **Single-Admin Gate**: Only one admin account is supported, compared on the server against `ADMIN_USERNAME` and `ADMIN_PASSWORD` using SHA-256 digests and `crypto.timingSafeEqual`.
- **In-Memory Session Token**: Issued bearer session tokens stay strictly in JavaScript memory inside `src/services/api.ts` and are never written to `localStorage` or `sessionStorage`. Only UI state (`pcd_is_logged_in`, `pcd_theme_color`, `pcd_theme_mode`) is stored in `localStorage`.
- **Protected Proxy**: Every `/api/cloud/*` route requires a valid bearer token, URL-encodes path IDs, enforces the 10 MB upload limit and allowed `fileType` values, and applies a 30-second `AbortController` timeout.
- **Safe Previews**: Returned Base64 data URIs are validated with `isSafeDataUrl()` before rendering in `<img>`, `<audio>`, `<video>`, `<iframe>`, or download links.

## Server API Routes

### Authentication

- `GET /api/auth/status` — Check whether admin env vars are configured and the current session is authenticated
- `POST /api/auth/login` — Verify admin credentials and issue an in-memory bearer token
- `POST /api/auth/logout` — Revoke the current session token
- `GET /api/auth/me` — Return the authenticated admin session info

### Cloud Proxy (`/api/cloud/*`, Bearer Token Required)

- `GET /api/cloud/config` — Public-safe proxy config (host, timeout, max upload size)
- `GET /api/cloud/projects/stats` — Aggregate folder, file, category, and chunk row counts
- `GET /api/cloud/projects/by-label?label=...` — Resolve a folder ID by exact name
- `GET /api/cloud/projects` — List all folders
- `POST /api/cloud/projects` — Create a folder (idempotent by label)
- `PATCH /api/cloud/projects/:projectId` — Rename a folder
- `DELETE /api/cloud/projects/:projectId` — Delete a folder and its chunk rows
- `GET /api/cloud/assets/search?q=...` — Search assets across all folders
- `POST /api/cloud/assets/:assetId/move` — Move an asset to another folder
- `GET /api/cloud/projects/:projectId/assets` — List asset metadata in a folder (optional `?fileType=`)
- `GET /api/cloud/projects/:projectId/assets/:assetId` — Fetch asset detail including stitched Base64 `dataUrl`
- `POST /api/cloud/projects/:projectId/assets` — Upload a new file (multipart, max 10 MB)
- `PUT /api/cloud/projects/:projectId/assets/:assetId` — Replace an existing file (multipart, max 10 MB)
- `PATCH /api/cloud/projects/:projectId/assets/:assetId` — Update asset metadata (JSON)
- `DELETE /api/cloud/projects/:projectId/assets/:assetId` — Delete an asset and its chunk rows

## Project Structure

```text
├── server.ts                    # Express server, single-admin auth, & /api/cloud/* proxy
├── vite.config.ts               # Vite config (copies src/assets into dist/ on build)
├── .env.example                 # Environment variable template (no secrets)
└── src/
    ├── App.tsx                  # App shell, theme application, public/dashboard routing
    ├── index.css                # Tailwind v4, 12 DaisyUI themes, sharp button rules
    ├── assets/images/           # PNG Home visuals (transparent hero cutout + architecture) & About/Contact/Login imagery
    ├── services/api.ts          # Typed API client, in-memory token, dataUrl validator
    ├── types/cloud.ts           # Shared TypeScript interfaces & theme color metadata
    ├── store/                   # Redux Toolkit slices (auth, projects, assets + cache, ui)
    └── components/
        ├── HomePage.tsx         # Gradient wave hero + particles.js + transparent PNG cloud cutout
        ├── AboutPage.tsx        # Architecture banner + interactive SVG pipeline
        ├── ContactPage.tsx      # Workspace photo + validated contact form
        ├── LoginScreen.tsx      # Split-screen open-field admin login
        ├── ParticlesHero.tsx    # Interactive @tsparticles canvas component
        ├── PublicNavbar.tsx     # Top nav with Light/Dark + 6-color switcher
        ├── Sidebar.tsx          # Navigation, Folders list, usage meter, bottom Logout
        ├── TopBar.tsx           # Search bar, refresh, theme switcher, account menu
        ├── DriveView.tsx        # Grid/list files with live Base64 image thumbnails
        ├── ProjectsView.tsx     # Folders table, label lookup, copy ID, actions
        ├── AnalyticsView.tsx    # Theme-aware Recharts storage analytics
        ├── SearchView.tsx       # Cross-folder asset search
        ├── Modals.tsx           # Folder, upload, Base64 preview, edit, move, delete modals
        ├── ThemeSwitcher.tsx    # One-click Light/Dark toggle & 6-color palette picker
        └── ProgressBarLoader.tsx# DaisyUI progress bar loading indicator
```
