# MentorLink — 7 to 10 Minute Video Presentation Script

**Target Duration:** 7–10 minutes  
**Live App:** https://mentorlink-frontend.vercel.app

---

## 1. Introduce Yourself (~30 sec)
> "Hi everyone, my name is **[Your Name]**, and I'm a full-stack developer. Today I'm going to walk you through **MentorLink**, a 1-on-1 mentor–student live coding SaaS platform I built and deployed to production."

---

## 2. Introduction of the Project (~1 min)
> "MentorLink solves a simple everyday problem: when a mentor and student want to pair-program 1-on-1, they usually end up juggling a video call in one tab, chat in another, and screen-sharing an editor where only one person can type and the text gets blurry.
>
> MentorLink brings all three into **one private, real-time room**:
> 1. **1-on-1 WebRTC video and audio**,
> 2. a **collaborative Monaco code editor** with live language switching, and
> 3. **persistent session chat** — all scoped to a single mentor and a single student."

---

## 3. Research (~1 min)
> "Before building, I researched two common approaches:
> - **Generic video conferencing:** Screen-sharing consumes high bandwidth and doesn't allow simultaneous editing.
> - **Full cloud container IDEs:** Booting Docker containers per session adds latency and infrastructure cost that isn't necessary for 1-on-1 code walkthroughs and debugging.
>
> So I designed MentorLink around a lightweight browser-native **Monaco Editor** synced via **last-write-wins (LWW)** with monotonic server versions over **Socket.io**, paired with **peer-to-peer WebRTC** and **PostgreSQL Row Level Security**. That gives sub-second code sync without heavy container overhead."

---

## 4. Discuss the Tech Stack & the Reason (~1.5 min)
> "Let's look at the architecture and why each piece was chosen:
> - **Frontend — Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS:** Gives us fast routing, strict type safety, middleware route protection, and seamless deployment on **Vercel**.
> - **Backend — Node.js, Express, TypeScript, Socket.io:** Deployed on **Railway** rather than serverless functions because Socket.io rooms, in-memory `RoomState`, 10-second snapshot autosave, and idle-session cleanup require a persistent server.
> - **Database & Auth — Supabase (PostgreSQL + Auth + RLS):** Provides JWT authentication, an automatic `profiles` trigger on signup, and Row Level Security so only a session's mentor or bound student can read its data.
> - **Video — Native WebRTC (`RTCPeerConnection`):** Streams audio and video peer-to-peer, using Google STUN (and optional TURN relay via `/api/ice-servers`) with Socket.io handling offer/answer/ICE signaling."

---

## 5. Libraries Used (~1 min)
> "On the **frontend**, the key libraries are:
> - `@monaco-editor/react` for the VS Code-style editor,
> - `socket.io-client` for real-time code, chat, presence, and WebRTC signaling,
> - `@supabase/ssr` and `@supabase/supabase-js` for session cookies and auth,
> - `react-hook-form` + `zod` for form validation, and `lucide-react` + `sonner` for icons and toast notifications.
>
> On the **backend**, I used:
> - `express` + `socket.io`,
> - `zod` for strict request/payload validation,
> - `helmet`, `cors`, and `express-rate-limit` for security, and `pino` for structured logging."

---

## 6. Use Cases of the Project (~1 min)
> "Who is MentorLink built for?
> 1. **1-on-1 Coding Mentorship & Tutoring:** Mentors walk students through algorithms, React hooks, or debugging live.
> 2. **Technical Interview Prep & Mock Interviews:** Candidate and interviewer share a clean editor with 10 languages and video.
> 3. **Pair Programming & Code Reviews:** Quick invite link, no setup, and an automatic **Session Summary** at the end so the student keeps the final code and chat notes."

---

## 7. Go Through the Frontend — Live Walkthrough (~2.5–3 min)
*(Open `https://mentorlink-frontend.vercel.app` in your main browser, and have an Incognito window ready for the student.)*
1. **Landing Page (`/`):** "Here is the landing page—hero, room preview, features, and how-it-works."
2. **Mentor Signup & Dashboard (`/signup` → `/dashboard`):** "I'll sign up as a **Mentor**. On the dashboard, I can filter sessions (`All | Live | Scheduled | Ended`) and click **Create Session**."
3. **Create Session & Copy Invite Link:** "I'll create a TypeScript session, copy the private invite link, and enter the room."
4. **Student Joins (`/join/[token]`):** "In an Incognito window, I'll sign up as a **Student**, open the invite link, see the session preview, and click **Join Session**. Notice a second student is blocked with `409 Session is full`."
5. **Live Room (`/session/[id]`):**
   - **Code Sync:** "As I type in the Mentor's Monaco editor, it syncs in real time to the Student's editor with no cursor-jumping loops. Switching language from TypeScript to Python syncs to both sides."
   - **Chat:** "I can send messages both ways—system messages like 'joined' appear automatically, and everything is persisted in PostgreSQL."
   - **Video Controls:** "Mic and camera toggles update locally and show remote mute/camera-off indicators."
   - **Resilience:** "If I refresh the Student tab, the room restores the latest code snapshot, chat history, and reconnects."
6. **End Session & Summary (`/session/[id]/summary`):** "When the Mentor clicks **End**, both participants see the Session Ended modal and can open the **Summary** page to view, copy, or download the final code and read the full chat transcript."

---

## 8. Conclusion (~45 sec)
> "To wrap up: MentorLink is a complete, production-deployed 1-on-1 live coding SaaS built with Next.js, Express, Socket.io, WebRTC, Monaco Editor, and Supabase—hosted on Vercel and Railway. Thank you for watching!"
