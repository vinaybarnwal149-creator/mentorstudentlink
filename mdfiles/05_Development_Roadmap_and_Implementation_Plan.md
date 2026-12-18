# 05 — Development Roadmap & Implementation Plan

> Rule for the AI agent: work **phase by phase**. A phase is "done" only when its **Definition of Done (DoD)** is verified (tests run, manual check described). Update `docs/PROGRESS.md` after every phase. Stop and ask the user only at the **🛑 USER INPUT** gates.

## Phase 0 — Planning & Project Setup (Day 1–2)
**Tasks**
1. Read all documents in `/docs`; write `docs/PROGRESS.md` (checklist of every phase and requirement ID).
2. Initialize git (`main` + `develop`; feature branches `feat/<name>`; conventional commits).
3. Scaffold `frontend/` (Next.js + TS + Tailwind + shadcn/ui, ESLint/Prettier) and `backend/` (Express + TS, `tsx`/`ts-node-dev`, ESLint/Prettier).
4. Create `.env.example` files, `.gitignore`, root README skeleton, `supabase/migrations/001_init.sql`.
5. Add npm scripts: `dev`, `build`, `lint`, `test`, `typecheck`.
**🛑 USER INPUT:** Supabase URL + anon key + service-role key (+ confirm the Supabase project exists and the SQL was run — the agent provides the SQL and instructions).
**DoD:** both apps start locally; `/health` returns ok; the frontend shows the landing placeholder; the DB tables exist in Supabase.

## Phase 1 — Authentication & Roles (Day 2–3)
**Tasks:** Supabase clients (browser/server), signup/login pages, role selector, profile trigger verification, Next.js middleware route protection, backend auth middleware (`GET /api/me`), logout, settings page (name).
**DoD:** a new mentor and student can sign up/login; role is shown on the dashboard; unauthenticated access to `/dashboard` redirects to `/login`; `/api/me` returns 401 without a token and the profile with one.

## Phase 2 — Session Management (Day 3–5)
**Tasks:** REST endpoints #4–#10 with zod validation + authorization; dashboard (lists, cards, empty/loading states); create-session dialog with invite link copy; `/join/[token]` flow with all states; start/end actions; unit/API tests.
**DoD:** mentor creates → student joins by link → second student is blocked → mentor ends session; all verified by supertest + manually in two browsers.

## Phase 3 — Shared Code Editor (Day 5–7) ⭐ CORE
**Tasks:** Socket.io server with JWT handshake and room membership checks; `room:join` ack with state; in-memory `RoomState` + hydrate from snapshot; Monaco integration (`@monaco-editor/react`, dynamic import with `ssr:false`); `useCodeSync` with throttle (~120 ms), version handling, remote-apply guard; language select sync; autosave snapshot job; `GET /api/sessions/:id/code`.
**DoD:** typing in browser A appears in browser B with no loops/cursor jumps; language changes sync; refresh restores the code; a non-member socket is rejected (test).

## Phase 4 — Chat (Day 8–9)
**Tasks:** `chat:send`/`chat:message`, persistence, history endpoint, ChatPanel UI, system messages for join/leave/start/end, input validation and rate limiting, auto-scroll.
**DoD:** messages are delivered instantly, persist after refresh, system messages appear, >2000 chars is rejected, XSS payload `<img onerror>` renders as plain text.

## Phase 5 — Video Call / WebRTC (Day 9–11)
**Tasks:** `GET /api/ice-servers`; `useMediaDevices` (getUserMedia, permission errors); `useWebRTC` (mentor=offerer; offer/answer/ICE relay, candidate buffering, cleanup, `restartIce`); VideoPanel/VideoTile/ControlBar; mic/camera toggles with remote indicators; connection state UI.
**🛑 USER INPUT:** TURN credentials (recommended) — without them, calls may fail across some networks. The agent shows how to get free ones.
**DoD:** two browsers (ideally two devices/networks) see/hear each other; toggles work; leaving/closing tab stops the camera light; permission-denied state shown.

## Phase 6 — Integration & Resilience (Day 11–12)
**Tasks:** assemble `RoomShell` (editor + chat + video); reconnect banner and auto re-join/resync; refresh recovery including WebRTC renegotiation (`rtc:restart`); duplicate-tab replacement; participant leaves/returns flows; session end flow and summary page; timeout sweeper (`jobs/cleanup.ts`); mobile tabbed layout.
**DoD (manual test script):** refresh each user mid-call; toggle offline for 10 s; close one tab; wait for the idle timeout (use a short env value); end the session → both see the ended modal; the summary page shows code + chat.

## Phase 7 — Quality, Polish & Docs (Day 12–13)
**Tasks:** landing page final design, favicon/logo, loading/empty/error states everywhere, toasts, accessibility pass (labels, focus, contrast), responsive pass (360px, 768px, 1280px), run lint/typecheck/tests/Playwright smoke, security checklist review (Architecture doc §7), write README (overview, features, architecture diagram, tech stack, setup, env vars, deployment, limitations, screenshots placeholders), write `docs/DEMO_SCRIPT.md`.
**DoD:** all checks are green; README complete; no console errors in the main flow.

## Phase 8 — Deployment (Day 13–14)
**Tasks:** deploy the backend (Railway/Render) → set env vars → note the URL; deploy the frontend (Vercel, root `frontend`) with env vars pointing to the backend; set Supabase Auth Site URL & redirect URLs; set `FRONTEND_URL` in the backend; test production end-to-end on two devices; fix CORS/WebSocket/cookie issues; final README update with the live URL.
**🛑 USER INPUT:** accounts on Vercel and Railway/Render + GitHub repo access; optional custom domain.
**DoD:** the live URL works for the entire flow including video across two networks.

## Phase 9 — Demo & Handoff (Day 14)
Agent prepares `docs/DEMO_SCRIPT.md` (shot list below) and a final summary; the **user** records the demo video.
**Demo shot list (≈2–3 min):** 1) landing page 2) mentor signup/login 3) create session, copy link 4) student (incognito/other device) joins 5) code typing sync + language change 6) chat 7) video toggles 8) refresh/reconnect 9) end session + summary 10) architecture slide/README quick tour.

## Optional Bonus (only after Phase 9 and with the user's approval)
Remote cursors; code-execution sandbox (e.g., Judge0 — needs API key; ⚠️ security); AI code suggestions (needs an Anthropic/OpenAI key). Session recording stays out of scope.

## Requirement Traceability (agent must tick these in PROGRESS.md)
FR-1 Auth → P1 | FR-2 Dashboard → P2 | FR-3 Sessions → P2 | FR-4 Editor → P3 | FR-5 Chat → P4 | FR-6 Video → P5 | FR-7 Resilience → P6 | NFRs → P7 | Deploy → P8

## Git & Quality Conventions
- Commit format: `feat(editor): throttle code:change emits`.
- One PR/branch per phase merged into `develop`, then `main` after the DoD is verified.
- No TODO left without an entry in `docs/PROGRESS.md` under "Known issues".
- Tests added with each phase; do not move on with failing tests.

## Communication Protocol for the AI Agent
1. At the start of each phase, state the plan in ≤10 bullets.
2. If blocked by a missing credential/asset, **stop at the gate** and use this format:
   `NEEDED FROM YOU: <item> | WHY: <reason> | HOW TO GET IT: <steps> | WHERE TO PUT IT: <file/var>` — meanwhile continue any work not blocked (use mocks/placeholders).
3. When multiple approaches exist, present **Recommended: X because …** and alternatives in one line each, then proceed with X unless the user objects.
4. At the end of each phase: report what's done, how it was tested, what's next.
