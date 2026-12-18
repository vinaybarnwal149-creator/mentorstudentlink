# 03 — Technical Architecture & Technology Stack

## 1. High-Level Architecture
```
 ┌────────────────────┐        HTTPS (REST)        ┌─────────────────────────┐
 │  Next.js Frontend  │ ─────────────────────────► │  Express API + Socket.io │
 │  (Vercel)          │ ◄───────────────────────── │  (Railway / Render)      │
 │  React+TS+Tailwind │        WebSocket           │  Node.js + TypeScript    │
 │  Monaco, WebRTC    │ ◄────────────────────────► │                          │
 └─────────┬──────────┘                            └───────────┬─────────────┘
           │ Supabase JS (auth, anon key)                      │ service-role key
           ▼                                                   ▼
 ┌───────────────────────────────────────────────────────────────────────┐
 │ Supabase: Auth (JWT) • PostgreSQL (RLS) • Storage (avatars)           │
 └───────────────────────────────────────────────────────────────────────┘

 Peer-to-peer media:  Browser A ◄──── WebRTC (SRTP) ────► Browser B
                      (STUN for discovery, TURN relay as fallback;
                       signaling = Socket.io events through the backend)
```

## 2. Technology Stack (final decisions)
| Layer | Choice | Reason |
|---|---|---|
| Frontend framework | **Next.js (latest stable, App Router) + React + TypeScript (strict)** | Industry standard, great Vercel integration |
| Styling | **Tailwind CSS + shadcn/ui + lucide-react** | Fast, consistent, accessible components |
| Editor | **Monaco Editor via `@monaco-editor/react`** | VS Code editing experience |
| Forms/validation | `react-hook-form` + `zod` | Shared schemas, strong typing |
| State | React state/context + small hooks (no Redux). Optional `zustand` for room state | Keep simple |
| Backend | **Node.js 20+ + Express + TypeScript** (NestJS only if the user explicitly requests) | Simple for 2-week MVP |
| Realtime | **Socket.io (server + client)** | Reliable reconnection and rooms |
| Video/Audio | **Browser WebRTC (native `RTCPeerConnection`)**, signaling via Socket.io | No third-party SDK needed |
| Auth | **Supabase Auth (email/password)**, JWT verified by backend | Required in the roadmap |
| Database | **PostgreSQL on Supabase**, RLS enabled | Required in the roadmap |
| Storage | Supabase Storage (avatars only, optional) | Minimal |
| Validation (backend) | `zod` | Input safety |
| Security middleware | `helmet`, `cors`, `express-rate-limit` | Basic hardening |
| Logging | `pino` + `pino-http` | Structured logs |
| Testing | `vitest` (unit), `supertest` (API), Playwright (e2e smoke, 2 browser contexts) | Verifies the core flow |
| Lint/format | ESLint + Prettier + `husky` (optional) | Code quality |
| Hosting | Vercel (frontend), Railway (preferred) or Render (backend) | Per the roadmap |
| ICE | Public Google STUN + free TURN (Metered Open Relay or Twilio/Xirsys free tier) | STUN alone fails on strict NATs |
| Package manager | `npm` (or `pnpm` if the user prefers) | |

## 3. Repository Structure (monorepo-style, two apps)
```
mentorlink/
├─ docs/                      ← the uploaded project documents
├─ frontend/                  ← Next.js app (deployed to Vercel, root dir = frontend)
│  ├─ app/ (marketing)/ (auth)/ (app)/ ...
│  ├─ components/ hooks/ lib/ types/
│  ├─ middleware.ts
│  ├─ .env.local.example
│  └─ package.json
├─ backend/                   ← Express + Socket.io (deployed to Railway/Render)
│  ├─ src/
│  │  ├─ index.ts             (bootstrap: http server + socket)
│  │  ├─ app.ts               (express app, middleware)
│  │  ├─ config/env.ts        (zod-validated env)
│  │  ├─ lib/supabase.ts      (service-role client)
│  │  ├─ middleware/auth.ts, rateLimit.ts, error.ts, validate.ts
│  │  ├─ routes/sessions.ts, iceServers.ts, health.ts
│  │  ├─ controllers/ services/
│  │  ├─ sockets/index.ts, auth.ts, roomHandlers.ts, codeHandlers.ts,
│  │  │            chatHandlers.ts, rtcHandlers.ts, presence.ts
│  │  ├─ jobs/cleanup.ts      (timeout/stale session sweeper)
│  │  └─ types/
│  ├─ .env.example
│  └─ package.json
├─ supabase/
│  ├─ migrations/001_init.sql (schema + RLS + triggers)
│  └─ seed.sql (optional)
├─ README.md
└─ .gitignore
```

## 4. Authentication & Authorization Flow
1. Frontend uses Supabase JS (anon key) for signup/login. `role` and `full_name` are passed in `options.data` (user metadata); a DB trigger creates `profiles` with the role.
   - **Security note:** the role is only accepted from signup metadata and validated to `mentor|student` in the trigger. Role updates are blocked by RLS.
2. Next.js middleware (using `@supabase/ssr`) refreshes the session cookie and redirects unauthenticated users from `(app)` routes.
3. REST calls include `Authorization: Bearer <access_token>`. The backend `auth` middleware verifies it with `supabase.auth.getUser(token)` (or JWT secret verification) and loads the profile (role).
4. Socket.io handshake sends `auth: { token }`. The server verifies it before accepting; unauthenticated sockets are rejected.
5. Room join authorization: the server checks that the user is the session's mentor or bound student, and that the session is not `ended`.

## 5. Real-time Design (Socket.io)
- Namespace: default `/`. Room name: `session:{sessionId}`.
- Server keeps an **in-memory room state** (`Map<sessionId, RoomState>`):
  `{ code, language, version, participants: Map<userId, {socketId, role, name}>, lastActivityAt, snapshotDirty }`.
  Hydrated from the latest `code_snapshots` row the first time the room is opened.
- **Code sync (last-write-wins):** client sends `code:change { sessionId, content, version }` (throttled ≈120 ms, trailing edge). The server sets `version = max(serverVersion+1)`, stores the content, broadcasts `code:update { content, version, authorId }` to the *other* socket only. Clients apply remote content only if `version > localVersion`, using an `isApplyingRemote` flag and preserving the cursor/selection where possible (`executeEdits` or `pushEditOperations` over a full replace if feasible).
- **Autosave:** every 10 s, if `snapshotDirty`, upsert into `code_snapshots`; also on session end/last-leave.
- **Chat:** `chat:send` → validate → insert in `messages` → `io.to(room).emit('chat:message', msg)`.
- **Presence:** on join/leave emit `presence:update` with the list of online participants; also insert a system message.
- **Duplicate connection handling:** if the same user joins again, emit `session:replaced` to the old socket and disconnect it from the room.
- **Timeouts:** the sweeper runs every minute; sessions with zero connected participants for `SESSION_IDLE_TIMEOUT_MIN` (default 15) or older than `SESSION_MAX_HOURS` (default 3) are set to `ended`.

### 5.1 WebRTC Signaling Flow
```
Mentor (offerer)                Server                 Student (answerer)
   │  join room ───────────────►│◄──────────── join room │
   │◄── presence: student online│                        │
   │  getUserMedia, create PC, addTracks                 │
   │  createOffer → rtc:offer ─►│── rtc:offer ──────────►│
   │                            │      setRemote, createAnswer
   │◄── rtc:answer ◄────────────│◄──────── rtc:answer ───│
   │  rtc:ice-candidate ◄──────►│◄──► rtc:ice-candidate  │
   │            ◄══════ media flows peer-to-peer ═══════►│
```
Rules:
- Mentor is always the offerer; negotiation starts when **both** peers are present and have joined media (or after a `rtc:ready` event from each).
- Buffer ICE candidates that arrive before `setRemoteDescription`.
- On peer rejoin/refresh: tear down the old `RTCPeerConnection`, create a new one, and restart negotiation. On `iceConnectionState === 'failed'` try `restartIce()` once and then show Retry.
- Stop all tracks and close the connection on leave/unmount.
- Camera/mic toggles use `track.enabled`, and the state is relayed via `rtc:media-state { audio, video }` for remote indicators.
- ICE servers fetched from `GET /api/ice-servers` (backend builds the list from env: STUN URL(s) + TURN URL/username/credential).

## 6. Environment Variables
### frontend/.env.local
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```
### backend/.env
```
NODE_ENV=development
PORT=4000
FRONTEND_URL=http://localhost:3000          # CORS + invite links (comma-separated list allowed)
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=                   # SERVER ONLY, never expose to the client
SUPABASE_JWT_SECRET=                         # if verifying JWTs locally (optional)
STUN_URLS=stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302
TURN_URL=                                    # e.g. turn:global.relay.metered.ca:80
TURN_USERNAME=
TURN_CREDENTIAL=
SESSION_IDLE_TIMEOUT_MIN=15
SESSION_MAX_HOURS=3
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=100
```
Both apps must ship an `.env.example`; real `.env` files are git-ignored.

## 7. Security Checklist
- [ ] CORS limited to `FRONTEND_URL`; Socket.io `cors.origin` the same.
- [ ] `helmet()` enabled; JSON body limit 100kb.
- [ ] Rate limits: REST general (100/min/IP), session creation (10/min/user), chat (≈5 msgs/sec/socket) and code-change payload cap (e.g. 200 KB).
- [ ] All inputs validated with zod; UUID checks on IDs.
- [ ] Authorization on every REST route and every socket event (membership check).
- [ ] Invite tokens: 32+ random bytes (`crypto.randomBytes`), url-safe, unique index.
- [ ] RLS enabled on every table; the service role key only on the backend.
- [ ] Chat rendered as text, never `dangerouslySetInnerHTML`.
- [ ] Secrets only via env vars; `.env*` in `.gitignore`.
- [ ] TURN credentials delivered through an authenticated endpoint only.

## 8. Deployment Architecture
| Component | Platform | Notes |
|---|---|---|
| Frontend | Vercel | Root directory `frontend`; env vars set in the dashboard |
| Backend | Railway (preferred) / Render | Root directory `backend`; build `npm run build`; start `npm start`; health check `/health`; WebSocket support is enabled by default |
| DB/Auth | Supabase project | Run `supabase/migrations/001_init.sql`; set Auth Site URL + Redirect URLs to the Vercel domain |
| Domain | Optional | Custom domain on Vercel; backend can use the platform subdomain |
- Render free tier sleeps after inactivity → document it or add a UI "waking up server" state; Railway avoids this on its paid/trial credit.
- Single backend instance only (in-memory room state). Documented limitation: no horizontal scaling.

## 9. Testing Strategy
- Unit: validators, room-state reducer (version logic), utilities.
- API: supertest on session create/join/end including authorization failures.
- Socket: integration test with two `socket.io-client` instances verifying code sync, chat and rejection of non-members.
- E2E (Playwright): mentor + student in two contexts: signup → create → join → type → chat → end. WebRTC is verified manually with fake media flags (`--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`) where possible.
- Manual checklist: refresh test, disconnect test (toggle offline), two different networks, mobile browser.

## 10. Known Limitations (put these in README)
Last-write-wins can overwrite simultaneous edits; no recording/screen share/group calls; single server instance; TURN free tier limits; Safari may require user gesture for autoplay (video elements `muted`/`playsInline` handled).
