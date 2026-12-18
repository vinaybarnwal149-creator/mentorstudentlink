# 02 — UI/UX Design & Page Structure

## 1. Design Principles
1. **Clean and focused:** the session room is the product; everything else is minimal.
2. **Developer-friendly dark theme by default**, with light theme support via CSS variables.
3. **Clear status at all times:** connection state, who is online, session status.
4. **Every async action has loading, success and error feedback** (toasts + inline).
5. Mobile-first responsive; desktop-optimized room layout.

## 2. Visual System
| Token | Value (suggested; may be adjusted if branding is provided) |
|---|---|
| Primary | Indigo `#6366F1` (hover `#4F46E5`) |
| Accent | Emerald `#10B981` (success/live) |
| Danger | Red `#EF4444` |
| Warning | Amber `#F59E0B` |
| Background (dark) | `#0B0F19`; surface `#111827`; border `#1F2937` |
| Text | primary `#F3F4F6`; muted `#9CA3AF` |
| Font | Inter (UI), JetBrains Mono (code/Monaco) via `next/font` |
| Radius | `rounded-xl` cards, `rounded-lg` inputs/buttons |
| Components | shadcn/ui: Button, Input, Label, Card, Badge, Dialog, DropdownMenu, Select, Tabs, Toast (sonner), Skeleton, Avatar, Tooltip |
| Icons | lucide-react |

Logo: use a simple text wordmark "MentorLink" + a `lucide` icon (e.g., `Code2`) until the user supplies a logo.

## 3. Sitemap & Routes
| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Landing page |
| `/signup` | Guest only | Create account with role |
| `/login` | Guest only | Sign in |
| `/dashboard` | Auth | Role-aware session list |
| `/sessions/new` | Mentor | Create-session form (or modal on dashboard) |
| `/join/[token]` | Auth (redirect to login if needed) | Invite preview + join |
| `/session/[id]` | Auth + participant | **Live room** |
| `/session/[id]/summary` | Auth + participant | Ended-session summary (final code, chat history) |
| `/settings` | Auth | Profile name/avatar, sign out |
| `/not-found`, `/error` | Public | Friendly 404 / error pages |

Next.js App Router. Route groups: `(marketing)`, `(auth)`, `(app)`. Middleware guards `(app)`.

## 4. Page Specifications

### 4.1 Landing page `/`
Sections:
1. **Navbar:** logo, links (Features, How it works), buttons Login / Get Started.
2. **Hero:** headline ("Learn to code, live — 1-on-1."), subheadline, CTAs (Get Started, Login), a mock screenshot of the room (placeholder image acceptable).
3. **Features grid (3–4 cards):** Live video, Shared code editor, Real-time chat, Private sessions.
4. **How it works (3 steps):** Mentor creates session → Student joins via link → Code together.
5. **Footer:** copyright, GitHub link (user-provided).

### 4.2 Signup `/signup`
Card form: Full name, Email, Password, Confirm password, **Role selector** (segmented control: Mentor | Student). Submit → loading state → redirect to `/dashboard` (or the `redirect` param). Link to login. Inline validation (zod + react-hook-form).

### 4.3 Login `/login`
Email, Password, "Sign in". Error toast on invalid credentials. Link to signup. Honor `?redirect=`.

### 4.4 Dashboard `/dashboard`
- Header: greeting + role badge.
- **Mentor view:** "Create session" primary button; tabs `All | Live | Scheduled | Ended`; session cards.
- **Student view:** "Join with invite link" input (paste link or token); session cards of joined sessions.
- Session card: title, language badge, status badge (Live = green pulse), created time, participant names, actions: *Enter room*, *Copy invite link* (mentor, scheduled/active only), *End* (mentor, with confirm dialog), *View summary* (ended).
- Empty state with illustration/icon and CTA. Skeleton loaders while fetching.

### 4.5 Create session (dialog or `/sessions/new`)
Fields: Title (required, 3–80 chars), Language (select). On success: show the invite link with a Copy button and an "Enter room" button.

### 4.6 Join page `/join/[token]`
- Fetch preview (title, mentor name, status). States: **valid** (Join button), **already joined by you** (Enter room), **full**, **ended**, **invalid/expired**. Students only; a mentor opening it sees "You are a mentor — only students can join".

### 4.7 Session room `/session/[id]` (CORE)
**Desktop layout (≥1024px):**
```
┌──────────────────────────────────────────────────────────────┐
│ Top bar: title • language select • status • timer • [End]    │
├───────────────────────────────────────────┬──────────────────┤
│                                           │  Video (remote)  │
│            Monaco Code Editor             │  Video (local)   │
│            (≈65% width)                   ├──────────────────┤
│                                           │  Chat panel      │
│                                           │  (messages+input)│
├───────────────────────────────────────────┴──────────────────┤
│ Bottom bar: mic • camera • leave • connection indicator      │
└──────────────────────────────────────────────────────────────┘
```
- Resizable editor/side-panel split is a nice-to-have (CSS-only fixed split is acceptable).
- Top bar: back to dashboard, session title, **language dropdown** (both users can change; synced), live badge, elapsed timer, participants' online dots, **End session** (mentor only, confirm dialog).
- Video column: remote video large (16:9), local preview small and muted; avatar fallback with initials when camera off; mute/camera-off icon overlays on tiles.
- Chat: scrollable list; own messages right-aligned; system messages centered, muted italic; timestamp `HH:mm`; input with Enter to send, Shift+Enter for newline; disabled when the session is ended.
- Bottom control bar: Mic toggle, Camera toggle, Leave (returns to dashboard; session stays active), connection indicator (green/yellow/red).

**Mobile layout (<1024px):** top bar compact; main area uses **tabs: Code | Video | Chat**; a floating mini local-video preview persists across tabs (optional); control bar fixed at the bottom.

**Room states to design:**
| State | UI |
|---|---|
| Loading | Full-room skeleton |
| Waiting for other participant | Overlay/banner in the video panel "Waiting for {name} to join…" |
| Waiting for mentor to start | Student sees a banner; editor read-only until active (if the manual-start approach is used) |
| Reconnecting | Amber banner at top; editor temporarily read-only |
| Media permission denied | Panel message with "How to allow camera/mic" help text + Retry |
| Session ended | Modal "Session ended" → button to the summary page; editor read-only |
| No access | Full-page 403 message |
| Duplicate tab | Modal "Session is open in another tab" with "Use this tab" button |

### 4.8 Summary `/session/[id]/summary`
Session metadata (title, duration, participants), read-only Monaco with the final code (+ language), chat transcript, "Copy code" and "Download code" (single file with the right extension) buttons.

### 4.9 Settings `/settings`
Edit full name, avatar upload (Supabase Storage bucket `avatars`, optional), sign-out button.

## 5. Component Inventory (suggested file structure)
```
components/
  ui/                 (shadcn)
  layout/Navbar.tsx, Footer.tsx, AppShell.tsx, ThemeToggle.tsx
  auth/LoginForm.tsx, SignupForm.tsx, RoleSelector.tsx
  dashboard/SessionCard.tsx, SessionList.tsx, CreateSessionDialog.tsx, JoinByLinkForm.tsx, EmptyState.tsx
  room/RoomShell.tsx, TopBar.tsx, CodeEditor.tsx, LanguageSelect.tsx,
       ChatPanel.tsx, ChatMessage.tsx, VideoPanel.tsx, VideoTile.tsx,
       ControlBar.tsx, ConnectionBanner.tsx, SessionEndedModal.tsx, PermissionHelp.tsx
  common/StatusBadge.tsx, CopyButton.tsx, ConfirmDialog.tsx, Spinner.tsx
hooks/ useAuth, useSocket, useRoom, useCodeSync, useChat, useWebRTC, useMediaDevices, useTimer
lib/ supabase/client.ts, supabase/server.ts, api.ts, socket.ts, constants.ts, utils.ts
```

## 6. UX Details & Microcopy
- Toasts: "Session created", "Invite link copied", "Student joined", "Connection lost. Reconnecting…", "Reconnected".
- Confirm dialogs for destructive actions (End session, Leave while live).
- Buttons show spinners and are disabled while submitting.
- Focus management: autofocus first form field; Esc closes dialogs.
- All icon-only buttons have `aria-label` and tooltips.

## 7. Responsive Breakpoints
Tailwind defaults: `sm 640`, `md 768`, `lg 1024`, `xl 1280`. The room switches layout at `lg`.

## 8. Assets
- Provided by the user if available: logo (SVG/PNG), favicon, brand colors, hero screenshot, GitHub/LinkedIn URLs.
- Otherwise the agent generates a text wordmark, uses lucide icons, creates a favicon from the icon, and builds a mock hero visual with CSS.
