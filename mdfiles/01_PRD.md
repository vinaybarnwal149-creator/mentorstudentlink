# 01 — Product Requirements Document (PRD)
**Project name (working title):** MentorLink — 1-on-1 Mentor–Student Live Coding Platform
**Version:** 1.0 | **Type:** Portfolio-grade MVP (2-week fast-track) | **Status:** Ready for development

---

## 1. Vision & Goal
Build a web platform where a **mentor** and a **student** meet in a **private 1-on-1 session** and can:
1. Video call in real time (WebRTC).
2. Chat via messages (persisted).
3. Collaboratively edit code in a shared editor (Monaco, real-time sync).

**Primary purpose:** a working, demo-able, deployable product for a portfolio/resume. "Working product > perfect product."

## 2. Target Users & Roles
| Role | Description | Key abilities |
|---|---|---|
| Mentor | Creates and hosts sessions | Create session, share invite link, start/end session, change language |
| Student | Joins a mentor's session | Join via invite link, edit code, chat, video |

- Role is selected at signup and stored in `profiles.role`. Role cannot be changed by the user afterwards.
- One session = exactly **one mentor + one student** (max 2 participants).

## 3. Scope
### 3.1 In Scope (MVP — MUST build)
- Authentication (email + password via Supabase Auth), roles, protected routes.
- Dashboard (role-aware) listing sessions.
- Session management: create, invite link, join, start, end, status tracking.
- Session room with three panels: Code editor, Chat, Video.
- Real-time code sync (last-write-wins, throttled), language selection.
- Session-based chat with timestamps, system messages, DB persistence.
- 1-on-1 WebRTC video/audio with mic/camera toggle, Socket.io signaling.
- Disconnect/reconnect handling, refresh recovery, session timeout and cleanup.
- Code snapshot autosave so a refresh restores the latest code.
- Loading, empty and error states; responsive UI; dark mode default.
- Deployment (Vercel + Railway/Render), README, demo-video script.

### 3.2 Out of Scope (DO NOT build — scope control)
- Recording of sessions.
- Group calls (more than 2 participants).
- Screen sharing.
- OT/CRDT collaborative algorithms (use last-write-wins).
- Payments, subscriptions, mentor marketplace/booking/calendar.
- Code execution sandbox and AI code suggestions (optional bonus only after everything else is done and the user approves).
- Scaling claims (multi-node Socket.io, Redis adapter, etc.).

## 4. Functional Requirements

### FR-1 Authentication & Roles
- FR-1.1 Signup with: full name, email, password, role (mentor/student).
- FR-1.2 Login / logout. Session persisted via Supabase.
- FR-1.3 Password minimum 8 characters; show validation errors inline.
- FR-1.4 Profile row auto-created on signup (DB trigger).
- FR-1.5 Protected routes: unauthenticated users are redirected to `/login` (with `redirect` param so invite links resume after login).
- FR-1.6 Socket connections authenticated with the Supabase JWT; the backend verifies it on handshake.

### FR-2 Dashboard
- FR-2.1 Mentor sees: "Create session" button + list of own sessions (status badges: Scheduled, Live, Ended).
- FR-2.2 Student sees: sessions they have joined + an "Join with invite link" input.
- FR-2.3 Each session card: title, language, status, created date, actions (Open/Rejoin, Copy invite link (mentor), End (mentor)).

### FR-3 Session Management
- FR-3.1 Mentor creates a session with: title (required), default language (default JavaScript). Backend generates a unique, unguessable `invite_token`.
- FR-3.2 Invite link format: `{FRONTEND_URL}/join/{invite_token}`.
- FR-3.3 Student opens link → (login if needed) → sees a session preview (title, mentor name) → clicks "Join" → bound as `student_id`.
- FR-3.4 Only one student can be bound to a session. A second student gets "Session is full".
- FR-3.5 Mentor can Start the session (status `scheduled` → `active`). Student can enter the room but sees "Waiting for mentor to start" until active. (Simplification allowed: session becomes `active` automatically when the mentor enters the room — document the choice taken.)
- FR-3.6 Mentor can End the session (status → `ended`). All connected clients receive `session:ended`, are shown a summary, and are disconnected from the room.
- FR-3.7 Ended sessions are read-only: chat history and final code are viewable, but video/editing is disabled.
- FR-3.8 Authorization: only the session's mentor or bound student may access its room, messages and code.

### FR-4 Shared Code Editor (core)
- FR-4.1 Monaco Editor in the room, theme `vs-dark`.
- FR-4.2 Language selector: JavaScript, TypeScript, Python, Java, C++, C, HTML, CSS, JSON, SQL (extensible list).
- FR-4.3 Language change is synced to the other participant.
- FR-4.4 Real-time code sync via Socket.io. Changes throttled/debounced (~100–150 ms). Strategy: **last-write-wins** with a monotonically increasing `version`; ignore stale remote updates; do not echo the sender's own updates back into their editor.
- FR-4.5 Guard against feedback loops when applying remote edits (use a flag when calling `setValue`/applying edits).
- FR-4.6 Optional: remote cursor/selection indicator (build only after everything else works).
- FR-4.7 Autosave snapshot to DB every ~10 s when changed and on session end. On join/refresh, load the latest snapshot.
- FR-4.8 Show "Mentor/Student is typing…" is NOT required.

### FR-5 Chat
- FR-5.1 Messages sent via Socket.io, saved to the `messages` table, broadcast to the room.
- FR-5.2 Each message shows sender name, text, timestamp (local time).
- FR-5.3 System messages: "X joined", "X left", "Session started", "Session ended", "X reconnected".
- FR-5.4 History loaded when entering the room (last 200 messages).
- FR-5.5 Max message length 2000 chars; empty messages blocked; text rendered as plain text (XSS-safe).
- FR-5.6 Auto-scroll to the newest message; unread badge not required.

### FR-6 Video Call (WebRTC)
- FR-6.1 1-on-1 audio/video via RTCPeerConnection; signaling (offer, answer, ICE) via Socket.io.
- FR-6.2 Controls: mic on/off, camera on/off, leave call. Show remote mute/camera-off indicators.
- FR-6.3 Local preview (muted) + remote video; placeholder avatar when camera off.
- FR-6.4 Permission-denied and no-device states handled with clear messages.
- FR-6.5 ICE servers: public STUN (Google) + a free TURN relay (recommended — see Architecture doc). Credentials fetched from backend `GET /api/ice-servers`, not hardcoded in the client.
- FR-6.6 Deterministic roles to avoid offer collision: the **mentor is always the offerer**, the student the answerer. Use the "perfect negotiation" approach or simple ICE-restart when a peer rejoins.
- FR-6.7 Connection-state UI: connecting / connected / reconnecting / failed (with Retry button).

### FR-7 Resilience & Integration
- FR-7.1 Refresh: user rejoins the room, reloads code, chat history and re-establishes the video call.
- FR-7.2 Socket disconnect: show "Reconnecting…" banner; auto-rejoin room; resync code from the server's latest state.
- FR-7.3 User leaves mid-session: other user sees a system message + "Waiting for participant" state; session stays active.
- FR-7.4 Session timeout: if no participant is connected for 15 min (configurable via env), mark the session `ended` (cleanup job). Hard max duration 3 hours.
- FR-7.5 Duplicate tabs: a newer connection from the same user replaces the older one (older tab gets a "Session opened in another tab" notice).

## 5. Non-Functional Requirements
| Area | Requirement |
|---|---|
| Security | HTTPS only in production; JWT verified server-side; RLS on all tables; input validation (zod); rate limiting on REST + chat; CORS restricted to the frontend origin; no secrets in client bundles (only `NEXT_PUBLIC_*` anon keys). |
| Performance | Code sync latency < 300 ms on typical connections; initial room load < 3 s. |
| Responsiveness | Fully usable on desktop; on mobile, room panels become tabs (Video / Code / Chat). |
| Accessibility | Keyboard-navigable controls, labels on buttons, sufficient contrast, `aria-live` for new chat messages. |
| Browser support | Latest Chrome, Edge, Firefox, Safari (WebRTC permitted over HTTPS). |
| Code quality | TypeScript strict mode, ESLint + Prettier, no `any` unless justified, meaningful commit messages, env-based config. |
| Observability | Structured server logs (pino); `/health` endpoint. |

## 6. User Stories & Acceptance Criteria (summary)
| ID | Story | Acceptance criteria |
|---|---|---|
| US-1 | As a visitor I can sign up as mentor or student | Account + profile with chosen role exist; I land on the dashboard |
| US-2 | As a mentor I can create a session and copy an invite link | Session appears in list as Scheduled; link copies to clipboard |
| US-3 | As a student I can join through the link | After login I land in the room; the mentor sees "Student joined" |
| US-4 | As either user I can edit code and see the other's changes | Typing in one browser appears in the other within ~300 ms; no cursor jumping loops |
| US-5 | As either user I can chat | Messages appear live and persist after refresh |
| US-6 | As either user I can video call | Both see/hear each other; toggles work and are reflected remotely |
| US-7 | As a mentor I can end the session | Both clients show the "Session ended" screen; the room becomes read-only |
| US-8 | As a user I can refresh without losing state | Code, chat and call recover automatically |
| US-9 | As a non-participant I cannot access a room | API returns 403; UI shows "No access" |

## 7. Success Metrics (for portfolio demo)
- Complete flow demonstrable in < 3 minutes in a demo video.
- Live URL working over HTTPS on two different devices/networks.
- README with architecture diagram, setup instructions, screenshots, known limitations.

## 8. Assumptions & Constraints
- Single developer, 14 days, free-tier hosting.
- Free-tier backends (e.g., Render) may sleep; document cold-start behaviour or prefer Railway.
- No email verification enforcement for MVP (can be toggled off in Supabase for faster demos; recommend turning it ON before production if SMTP is configured).

## 9. Risks & Mitigations
| Risk | Mitigation |
|---|---|
| WebRTC fails behind strict NAT with STUN-only | Add a free TURN service (Metered Open Relay or similar) |
| Editor feedback loops/cursor jumps | Apply-remote flag, version numbers, no echo to sender |
| Free backend sleeping breaks sockets | Use Railway, or add a keep-alive ping and a "waking server" UI |
| Scope creep | Out-of-scope list above is binding |
