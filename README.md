# MentorLink — 1-on-1 Mentor–Student Live Coding Platform

**Live Frontend:** https://mentorlink-frontend.vercel.app  
**Live Backend:** https://mentorlink-backend-production.up.railway.app  
**Repository:** https://github.com/vinaybarnwal149-creator/mentorstudentlink

---

## 1. Introduction
**MentorLink** is a full-stack SaaS platform built for private **1-on-1 coding mentorship**. Instead of juggling a video call in one app, a chat window in another, and screen-sharing a local editor, MentorLink brings **real-time WebRTC video/audio**, a **synchronized Monaco code editor**, and **persistent session chat** into a single focused room.

- **Roles:** Mentors create sessions and share private invite links; Students join via link in one click.
- **1-on-1 Privacy:** Each room is strictly limited to one mentor and one student, enforced at both the API and database (RLS) layers.

---

## 2. Research
When researching existing tools for 1-on-1 coding mentorship:
- **Generic video tools (Zoom / Meet):** Screen sharing has high bandwidth overhead, blurry text, and doesn't let the student and mentor edit the same code simultaneously.
- **Heavy cloud IDEs:** Over-engineered for quick 30–60 minute mentoring calls with slow container boot times.
- **Design takeaway:** For 1-on-1 mentorship, a lightweight browser-native **Monaco Editor** synced via **last-write-wins (LWW)** over WebSockets, paired with **peer-to-peer WebRTC** and **PostgreSQL Row Level Security**, delivers near-instant responsiveness without container overhead.

---

## 3. Tech Stack & Reasons
| Layer | Technology | Reason |
|---|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript | Fast SSR/CSR routing, strict typing, seamless Vercel deployment |
| **Styling** | Tailwind CSS v4, Lucide Icons, Sonner | Rapid dark-mode-first UI with accessible, responsive components |
| **Code Editor** | Monaco Editor (`@monaco-editor/react`) | VS Code editing experience with syntax highlighting for 10 languages |
| **Backend** | Node.js, Express, TypeScript | Lightweight REST API + persistent process for in-memory room state |
| **Real-Time** | Socket.io | Reliable WebSocket rooms, auto-reconnect, and WebRTC signaling |
| **Video/Audio** | Native Browser WebRTC (`RTCPeerConnection`) | Low-latency peer-to-peer media with STUN/TURN traversal |
| **Auth & DB** | Supabase (Auth + PostgreSQL + RLS) | Managed JWT auth, relational schema, and database-level access control |
| **Hosting** | Vercel (Frontend) + Railway (Backend) | Optimal split: edge-served Next.js + always-on Node.js WebSocket server |

---

## 4. Libraries Used
- **Frontend:** `next`, `react`, `@monaco-editor/react`, `@supabase/ssr`, `@supabase/supabase-js`, `socket.io-client`, `react-hook-form`, `@hookform/resolvers`, `zod`, `lucide-react`, `sonner`, `clsx`, `tailwind-merge`.
- **Backend:** `express`, `socket.io`, `@supabase/supabase-js`, `ws`, `zod`, `helmet`, `cors`, `express-rate-limit`, `pino`, `pino-http`, `dotenv`.

---

## 5. Functionality & Screenshots

### Landing Page (`/`)
Clean entry point introducing MentorLink's 1-on-1 live coding workflow, features, and quick navigation to Sign Up / Sign In.
> `[Screenshot placeholder: Landing Page]`

### Role-Based Authentication (`/signup`, `/login`)
Users sign up as either **Mentor** or **Student** (role stored in `profiles` via PostgreSQL trigger). Backend creates confirmed accounts securely via Supabase Admin API and verifies JWTs on every REST and Socket.io request.
> `[Screenshot placeholder: Signup & Login]`

### Role-Aware Dashboard (`/dashboard`)
- **Mentor view:** Filterable session list (`All | Live | Scheduled | Ended`), **Create Session** dialog, one-click **Invite Link** copy, and **End** controls.
- **Student view:** Paste an invite link/token to preview and join, or reopen joined sessions.
> `[Screenshot placeholder: Mentor & Student Dashboard]`

### Live Session Room (`/session/[id]`)
- **Shared Monaco Editor (~65% desktop):** Throttled real-time code sync (`~120ms`) with monotonic versioning, feedback-loop guard, synced language selector (10 languages), and 10-second DB snapshot autosave.
- **WebRTC Video Panel:** Peer-to-peer video/audio (mentor as offerer, ICE candidate buffering, mic/camera toggles with remote status indicators).
- **Persistent Chat:** Real-time messages + system events (`joined`, `left`, `started`, `ended`) stored in PostgreSQL.
- **Mobile Responsive:** Switches cleanly to `Code | Video | Chat` tabs below `1024px`.
> `[Screenshot placeholder: Live Session Room]`

### Session Summary (`/session/[id]/summary`)
Ended sessions become read-only and display session metadata, duration, final code in Monaco (with **Copy** and **Download**), and the full chat transcript.
> `[Screenshot placeholder: Session Summary]`

---

## 6. Conclusion
MentorLink demonstrates how combining **Next.js**, **Socket.io**, **WebRTC**, **Monaco Editor**, and **Supabase** creates a fast, private, production-ready 1-on-1 mentorship experience—deployed end-to-end on Vercel and Railway.
