# MentorLink — Progress Tracker

## Requirement Traceability
- [x] **P0**: Project setup, `.env.example`, `.gitignore`, `supabase/migrations/001_init.sql`, `README.md`
- [x] **FR-1 (P1)**: Authentication & Roles (Supabase Auth, `POST /api/auth/signup`, login, logout, role selector, protected routes, `/api/me`, `/settings`)
- [x] **FR-2 (P2)**: Dashboard (mentor & student views, filters, cards, empty/loading states)
- [x] **FR-3 (P2)**: Session Management (create, invite link, `/join/[token]`, start/end, authorization)
- [x] **FR-4 (P3)**: Shared Code Editor (Monaco `vs-dark`, LWW sync with version, language sync, autosave, `/code`)
- [x] **FR-5 (P4)**: Chat (Socket.io, DB persistence, system messages, history, XSS-safe, rate limit)
- [x] **FR-6 (P5)**: Video Call / WebRTC (`GET /api/ice-servers`, mentor=offerer, ICE buffering, toggles, permission states)
- [x] **FR-7 (P6)**: Resilience & Integration (refresh recovery, reconnect banner, duplicate tab, timeout sweeper, mobile tabs, summary page)
- [x] **NFRs (P7)**: Security checklist, responsive, accessibility, typecheck, lint, build, endpoint & page verification
- [x] **Deploy (P8)**: Backend deployed on Railway (`https://mentorlink-backend-production.up.railway.app`), Frontend deployed on Vercel (`https://mentorlink-frontend.vercel.app`), live E2E verified
- [x] **Docs (P9)**: `README.md`, `docs/DEMO_SCRIPT.md`, `docs/DEPLOYMENT_CHECKLIST.md`

## Production URLs
- **Frontend:** `https://mentorlink-frontend.vercel.app`
- **Backend:** `https://mentorlink-backend-production.up.railway.app`
- **Repo:** `https://github.com/vinaybarnwal149-creator/mentorstudentlink`

## Decisions
- **Recommended: Added `ws` WebSocket polyfill + `.nvmrc` (`22`) in `backend/`** because Railway's Node 20 runtime lacked global `WebSocket` required by `@supabase/realtime-js`.
- **Recommended: Separate Railway backend + Vercel frontend** because Socket.io + in-memory `RoomState` + background `setInterval` jobs require a persistent Node.js server.

## Manual Steps Remaining for User
- Configure Supabase **Authentication → URL Configuration** (`Site URL` and `Redirect URLs`).
- Disable **Vercel Authentication** protection on `mentorlink-frontend` if public/incognito access is desired.
- Add free **TURN** credentials (Metered Open Relay) to Railway if WebRTC fails across mobile/corporate NATs.
