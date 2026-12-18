# MentorLink — 1-on-1 Mentor–Student Live Coding Platform

A full-stack SaaS platform where a **mentor** and a **student** meet in a private 1-on-1 session with **real-time WebRTC video**, a **collaborative Monaco code editor**, and **persisted session chat**.

## Architecture

```mermaid
flowchart LR
  subgraph Client["Next.js 15 Frontend (Vercel)"]
    UI["App Router + Tailwind CSS"]
    Monaco["Monaco Editor (@monaco-editor/react)"]
    RTC["WebRTC (RTCPeerConnection)"]
    SClient["Socket.io Client"]
  end

  subgraph Server["Express + Socket.io Backend (Railway / Render)"]
    API["REST API (/api/*) + Zod + Helmet"]
    SServer["Socket.io Server (JWT + RoomState)"]
    Jobs["Autosave (10s) & Timeout Sweeper"]
  end

  subgraph Supa["Supabase"]
    Auth["Supabase Auth (JWT)"]
    PG["PostgreSQL + RLS"]
  end

  UI -->|HTTPS REST| API
  SClient <-->|WebSocket| SServer
  UI -->|Signup / Sign-in| Auth
  API -->|Service Role| PG
  API -->|Verify JWT / Create User| Auth
  RTC <-->|"Peer-to-Peer SRTP (STUN / TURN)"| RTC
```

## Features
- **Role-Based Auth (Supabase)**: Mentor & Student signup (`POST /api/auth/signup` via Supabase Admin + `signInWithPassword`), protected routes via Next.js middleware, JWT verification on REST & Socket.io.
- **Session Management**: Mentors create sessions with unguessable invite tokens (`/join/[token]`), start/end sessions, and view post-session summaries. Only 1 student can join a session.
- **Shared Code Editor**: Monaco Editor (`vs-dark`) with throttled last-write-wins sync, monotonic versioning, language selector sync (10 languages), and 10s DB snapshot autosave.
- **Persistent Chat**: Real-time Socket.io messaging with system events (join/leave/start/end), XSS-safe plain-text rendering, and rate limiting.
- **1-on-1 WebRTC Video**: Native `RTCPeerConnection` (mentor = offerer, student = answerer), ICE candidate buffering, mic/camera toggles with remote indicators, and STUN/TURN via `/api/ice-servers`.
- **Resilience**: Refresh recovery, reconnect banner, duplicate-tab replacement, mobile tabbed layout (`Code | Video | Chat`), and idle/max-duration session timeout sweeper.

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `@monaco-editor/react`, `socket.io-client`, `react-hook-form`, `zod`, `sonner`, `lucide-react` |
| Backend | Node.js 20+, Express, TypeScript, Socket.io, Zod, Helmet, CORS, `express-rate-limit`, Pino |
| Database & Auth | Supabase Auth + PostgreSQL with Row Level Security (`supabase/migrations/001_init.sql`) |
| Video/Audio | Browser WebRTC (`RTCPeerConnection`) + STUN/TURN |

## Local Setup

### 1. Database (Supabase)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/migrations/001_init.sql`.

### 2. Backend
```bash
cd backend
cp .env.example .env
# Fill SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and optionally TURN_*
npm install
npm run build
npm start
```

### 3. Frontend
```bash
cd frontend
cp .env.local.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run build
npm start
```

## Environment Variables
| Variable | App | Secret? | Description |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | frontend | No | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | frontend | No | Supabase anon/publishable key |
| `NEXT_PUBLIC_API_URL` | frontend | No | Backend REST URL (`http://localhost:4000`) |
| `NEXT_PUBLIC_SOCKET_URL` | frontend | No | Backend Socket.io URL (`http://localhost:4000`) |
| `NEXT_PUBLIC_APP_URL` | frontend | No | Frontend URL (`http://localhost:3000`) |
| `SUPABASE_URL` | backend | No | Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | backend | **Yes** | Supabase service-role key (server only) |
| `FRONTEND_URL` | backend | No | Allowed CORS origin(s) & invite base URL |
| `STUN_URLS` | backend | No | Comma-separated STUN URLs |
| `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` | backend | **Yes** | Optional TURN relay credentials |

## Deployment
1. **Backend (Railway / Render)**: Deploy `backend/` (`npm run build` → `npm start`), set health check `/health`, and configure backend env vars (`FRONTEND_URL` = your Vercel URL).
2. **Frontend (Vercel)**: Import repo, set **Root Directory** to `frontend`, and configure `NEXT_PUBLIC_*` env vars pointing to your Railway/Render backend URL.
3. **Supabase Auth**: Set **Site URL** and **Redirect URLs** to your Vercel domain.

## Known Limitations
- Code sync uses last-write-wins (LWW) with monotonic versions rather than CRDT/OT.
- Single backend instance (in-memory `RoomState`); horizontal scaling is out of scope for MVP.
- Session recording, screen sharing, and group calls (>2 participants) are out of scope.
