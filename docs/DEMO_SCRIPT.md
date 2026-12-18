# MentorLink — Demo Video Script (2–3 min)

1. **Landing Page (`/`)**: Show the hero, features grid, and how-it-works section.
2. **Mentor Signup / Login (`/signup`, `/login`)**: Sign in as Mentor and land on `/dashboard`.
3. **Create Session**: Click **Create Session**, enter title & language, copy the private invite link.
4. **Student Joins (`/join/[token]`)**: In an incognito window, log in as Student, open the invite link, click **Join Session**.
5. **Code Sync & Language Change (`/session/[id]`)**: Type in the Mentor's Monaco editor and show real-time sync in the Student's editor; switch language (e.g. TypeScript -> Python).
6. **Chat**: Send messages from both sides; point out system messages ("joined").
7. **Video Call**: Toggle mic and camera; show remote mute/camera-off indicators.
8. **Refresh Recovery**: Refresh the Student tab mid-session and show code, chat, and call recovering.
9. **End Session & Summary (`/session/[id]/summary`)**: Mentor clicks **End**, both see the ended modal, and view the read-only summary with Copy/Download code.
10. **Architecture Quick Tour**: Briefly show `README.md` and `supabase/migrations/001_init.sql`.
