# ClassPresence

SmartPresence is a cross-platform attendance experience for students, professors, and administrators. This repository contains the React + Vite frontend, Capacitor native wrappers, Supabase data access helpers, and the Python facial recognition API skeleton referenced in the cahier des charges.

## Tech Stack

- **Frontend**: React 19, Vite 7, TypeScript, Tailwind, shadcn/ui primitives, React Router, React Query, Sonner, Recharts
- **Native**: Capacitor (Camera, Geolocation, Haptics, StatusBar)
- **Backend**: Supabase (Edge Functions + Postgres) and Python Flask service for biometrics
- **Tooling**: Vitest, ESLint, Prettier, GitHub Actions CI

## Prerequisites

- Node.js 20+
- npm 10+
- Python 3.11+
- Supabase project with the `make-server-c5127dd1` Edge Function deployed

## 1. Environment Setup

1. Copy `.env.example` to `.env` (root) and `apps/web/.env.example` to `apps/web/.env`.
2. Provide the Supabase URL, anon key, and service role key. Never commit populated secrets.
3. Ensure the Python backend URL matches your runtime (default `http://localhost:8000`).

## 2. Bootstrap the workspace

```bash
npm run setup
```

This script installs the npm workspaces and the Python dependencies listed in `backend/requirements.txt`.

## 3. Useful Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Runs Vite (apps/web) and the Python API together via `concurrently` |
| `npm run dev:web` | Frontend only dev server |
| `npm run dev:backend` | Flask facial recognition API (debug) |
| `npm run build` | Builds the frontend bundle |
| `npm run lint` | ESLint flat config (frontend) |
| `npm run typecheck` | TypeScript project references |
| `npm run test:web` | Vitest unit tests |
| `npm run check` | Lint + typecheck + unit tests |
| `node scripts/seed.mjs --help` | Supabase seeding CLI |

## 4. Authentication & Access Control

- `/auth/register` lets staff or students create a local account stored in the browser (identifier + password + role). The identifier can be an email or matricule.
- `/auth/login` gates the rest of the application. Users must authenticate before accessing any dashboard.
- Admin portal access is hard-coded to `user: admin` / `password: admin` as requested; other accounts are limited to the role chosen at registration.
- Session state persists via localStorage so refreshing the page keeps you logged in. Use the header “Déconnexion” button to end the session.

## 5. Supabase Connectivity

- All Supabase keys are read from environment variables at runtime.
- `lib/supabase/healthCheck.ts` performs a lightweight HTTP ping to the `make-server-c5127dd1` function at startup.
- A global banner appears in the UI whenever connectivity fails, and retries use exponential backoff.
- When the `.env` placeholders are left intact, the app automatically switches to a mock Supabase dataset so the admin tables remain usable without a live project. Create/Delete mutations are disabled until real credentials are provided.
- Any accounts you register through `/auth/register` are surfaced in the Admin table even in mock mode, so you can validate the full workflow before wiring Supabase.

## 6. User Management Module

- Server-side pagination, filtering, and role-based queries using Supabase `select` with `count: 'exact'`.
- Retries on transient network errors, plus friendly error surfaces via Sonner toasts and inline states.
- Bulk import/export is handled through the `scripts/seed.mjs` CLI so that administrators can seed demo data without touching the database manually.

## 7. Attendance Camera Flow

1. Calibration step validates GPS accuracy and ensures the student is inside the configured geofence before enabling capture.
2. Fingerprint scan (WebAuthn on desktop, Capacitor/native-ready hook on mobile) is required before every biometric enrollment or attendance capture. Credentials are stored locally via the WebAuthn API and reused for subsequent verifications.
3. Native-first camera capture via Capacitor; browsers fall back to `<input type="file">`.
4. When the Python backend is unreachable, the UI displays actionable messaging with a retry/test button.

## 8. Code Splitting & Bundle Strategy

- Routes are lazily loaded per role (Student, Professor, Admin) using `React.lazy` and `Suspense`.
- Heavy components such as Recharts, attendance visualizations, and admin tables are dynamically imported.

## 9. Quality Pipeline

- ESLint/Prettier for style + correctness
- Vitest with Supabase/network mocks (starting with `lib/attendanceValidation`)
- GitHub Actions workflow (`ci.yml`) that installs Node + Python, runs lint/test/build, and surfaces diagnostics in pull requests.

## 10. Backend Python API

The Flask service in `backend/facial_recognition_api.py` exposes endpoints for:

- `/health` — readiness probe used by the frontend and CI
- `/register_face` — stores biometric templates (placeholder implementation)
- `/verify_face` — verifies presence using base64 photos + Supabase metadata

Extend `Recognizer` with an actual facial recognition pipeline (e.g., `face_recognition`, `mediapipe`) and wire it to Supabase storage for persistence.

## 11. Next Steps

- Deploy Supabase Edge Functions and update `.env` with live URLs.
- Configure Capacitor native shells (Android/iOS) using `npx cap add android` or `ios`.
- Expand Vitest coverage (auth hooks, Supabase client mocks, GPS validation) and consider Playwright for E2E.

Refer to the cahier des charges for the recommended week-by-week roadmap.
