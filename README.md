# MentorLink — 1-on-1 Mentor–Student Live Coding Platform

A full-stack SaaS platform for private 1-on-1 mentorship sessions featuring real-time WebRTC video, a collaborative Monaco code editor, and persistent session chat.

## Architecture
```
Next.js Frontend (App Router, Tailwind, Monaco, WebRTC)
        │  REST (HTTPS) + WebSocket (Socket.io)
        ▼
Express + Socket.io Backend (Node.js + TypeScript)
        │  Service-role client
        ▼
Supabase (Auth JWT + PostgreSQL + RLS)
```

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `@monaco-editor/react`, `socket.io-client`, `react-hook-form`, `zod`, `sonner`, `lucide-react`
- **Backend:** Node.js, Express, TypeScript, Socket.io, Zod, Helmet, CORS, `express-rate-limit`, Pino
- **Database & Auth:** Supabase Auth + PostgreSQL with Row Level Security (`supabase/migrations/001_init.sql`)
- **Video/Audio:** Native browser WebRTC (`RTCPeerConnection`) with STUN/TURN via `/api/ice-servers`

## Local Setup
1. **Database:** Create a Supabase project and run `supabase/migrations/001_init.sql` in the SQL Editor.
2. **Backend:**
   ```bash
   cd backend
   cp .env.example .env
   # Fill SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and optionally TURN_*
   npm install
   npm run dev
   ```
3. **Frontend:**
   ```bash
   cd frontend
   cp .env.local.example .env.local
   # Fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
   npm install
   npm run dev
   ```
4. **Local Dev Mode (without Supabase keys):** If `SUPABASE_URL` is left blank, the backend runs with an in-memory store seeded with demo mentor/student tokens, and `/login` exposes one-click Demo Mentor / Demo Student sign-in.

## Known Limitations
- Code sync uses last-write-wins (LWW) with monotonic versions rather than CRDT/OT.
- Single backend instance (in-memory room state); horizontal scaling is out of scope for MVP.
- Session recording, screen sharing, and group calls (>2 participants) are out of scope.
