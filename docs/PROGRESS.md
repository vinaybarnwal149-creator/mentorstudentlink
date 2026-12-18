# MentorLink — Progress Tracker

## Requirement Traceability
- [x] **P0**: Project setup, `.env.example`, `.gitignore`, `supabase/migrations/001_init.sql`, `README.md`
- [x] **FR-1 (P1)**: Authentication & Roles (signup, login, logout, role selector, protected routes, `/api/me`, `/settings`)
- [x] **FR-2 (P2)**: Dashboard (mentor & student views, filters, cards, empty/loading states)
- [x] **FR-3 (P2)**: Session Management (create, invite link, `/join/[token]`, start/end, authorization)
- [x] **FR-4 (P3)**: Shared Code Editor (Monaco `vs-dark`, LWW sync with version, language sync, autosave, `/code`)
- [x] **FR-5 (P4)**: Chat (Socket.io, DB persistence, system messages, history, XSS-safe, rate limit)
- [x] **FR-6 (P5)**: Video Call / WebRTC (`GET /api/ice-servers`, mentor=offerer, ICE buffering, toggles, permission states)
- [x] **FR-7 (P6)**: Resilience & Integration (refresh recovery, reconnect banner, duplicate tab, timeout sweeper, mobile tabs, summary page)
- [x] **NFRs (P7)**: Security checklist, responsive, accessibility, typecheck, build, endpoint & page verification
- [x] **Docs (P9)**: `README.md`, `docs/DEMO_SCRIPT.md`

## Decisions
- **Recommended: Build inside `website4/`** alongside `mdfiles/` because `website4` is the workspace project folder.
- **Recommended: Auto-activate session when mentor enters room AND support manual Start button** (both wired to `POST /api/sessions/:id/start`).
- **Recommended: MemoryDataStore fallback when Supabase env vars are empty** so all REST endpoints, Socket.io events, and UI pages can be verified locally before live Supabase credentials are added.

## Blocked / Needed From User
- Live Supabase credentials (`SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) and running `supabase/migrations/001_init.sql`.
- TURN credentials (`TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL`) for production WebRTC across strict NATs.
- Hosting accounts (Vercel + Railway/Render) for Phase 8 deployment.
