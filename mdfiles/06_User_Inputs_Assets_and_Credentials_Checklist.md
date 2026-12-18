# 06 — User Inputs, Assets & Credentials Checklist

Legend: 🔴 required to proceed | 🟡 recommended | 🟢 optional (the agent uses a default if missing)
**Security rule:** never paste secrets into chat messages or commit them. Put them only in the local `.env` / `.env.local` files (git-ignored) or in the hosting dashboards. The agent must remind the user of this.

## Stage 0 — Before development
| Priority | Item | Why needed | How to get it |
|---|---|---|---|
| 🔴 | Node.js 20+ and npm, Git installed | Run/build both apps | nodejs.org, git-scm.com |
| 🔴 | GitHub account + empty repo (e.g., `mentorlink`) | Source control + deployment hooks | github.com → New repository |
| 🟡 | Final project name & tagline (default: **MentorLink** — "Learn to code, live — 1-on-1.") | Branding on pages/README | You decide |
| 🟢 | Logo (SVG/PNG), favicon, brand colors | Branding (default: text wordmark + indigo palette) | Your design tool |
| 🟢 | Your name, GitHub & LinkedIn URLs | Footer / README / demo | — |

## Stage 1 — Supabase (Phase 0–1)
| Priority | Item | Why | How |
|---|---|---|---|
| 🔴 | Supabase project (free tier) | Auth + PostgreSQL + storage | supabase.com → New project; pick the region nearest your users |
| 🔴 | `SUPABASE_URL` | Client + server connection | Project Settings → API → Project URL |
| 🔴 | `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon/public key) | Browser auth | Settings → API |
| 🔴 | `SUPABASE_SERVICE_ROLE_KEY` | Backend privileged DB writes (**secret**) | Settings → API (server only!) |
| 🟡 | `SUPABASE_JWT_SECRET` | Optional local JWT verification | Settings → API → JWT secret |
| 🔴 | Run `supabase/migrations/001_init.sql` | Creates the tables + RLS + trigger | Supabase → SQL Editor → paste → Run |
| 🟡 | Auth settings: decide email confirmation ON/OFF for the demo | OFF = faster testing; ON needs an email redirect URL | Authentication → Providers → Email |
| 🟢 | Storage bucket `avatars` | Profile pictures | Storage → New bucket (public) |

## Stage 2 — WebRTC (Phase 5)
| Priority | Item | Why | How |
|---|---|---|---|
| 🟡→🔴 for production | TURN server credentials: `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` | Public STUN alone fails on many corporate/mobile networks; TURN relays media so calls always connect | Free: Metered.ca "Open Relay" (sign up → get credentials), or Xirsys/Twilio free tiers |
| 🟢 | Test devices | Verify the call across two devices/networks (laptop + phone on mobile data) | — |

## Stage 3 — Deployment (Phase 8)
| Priority | Item | Why | How |
|---|---|---|---|
| 🔴 | Vercel account (connect GitHub) | Host the frontend | vercel.com |
| 🔴 | Railway **or** Render account | Host the backend (WebSockets needed) | railway.app / render.com |
| 🔴 | Backend public URL (after the first deploy) | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL` | From the platform dashboard |
| 🔴 | Frontend public URL | `FRONTEND_URL` (CORS), Supabase redirect URLs | From Vercel |
| 🟢 | Custom domain | Professional URL | Buy at any registrar; the agent gives the DNS steps |
| 🟡 | Decision: Railway (no sleep, may need a paid/trial credit) vs Render free (sleeps after inactivity) | Affects the demo reliability | The agent recommends Railway |

## Stage 4 — Final deliverables (Phase 9)
| Item | Who |
|---|---|
| Demo video recording (screen + two browser windows/devices) | **You** — the agent supplies `docs/DEMO_SCRIPT.md` |
| Screenshots for the README (landing, dashboard, room) | You (agent leaves placeholders) |
| Resume bullet | Agent drafts it; you review |

## Content the agent will generate if you do not provide it
Landing page copy, microcopy, placeholder hero visual, favicon, README text, legal/privacy placeholder text (flagged as placeholder).

## Not needed (do not request)
Payment details, Stripe keys, email provider/SMTP (unless you enable email confirmation with a custom SMTP), video/image/audio assets, third-party AI keys (only for optional bonus).

## Environment variable master list
| Variable | App | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | frontend | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | frontend | No (public by design; RLS protects data) |
| `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_SOCKET_URL` / `NEXT_PUBLIC_APP_URL` | frontend | No |
| `SUPABASE_URL` | backend | No |
| `SUPABASE_SERVICE_ROLE_KEY` | backend | **YES** |
| `SUPABASE_JWT_SECRET` | backend | **YES** |
| `FRONTEND_URL`, `PORT`, `NODE_ENV` | backend | No |
| `STUN_URLS` | backend | No |
| `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` | backend | **YES** (credential) |
| `SESSION_IDLE_TIMEOUT_MIN`, `SESSION_MAX_HOURS`, `RATE_LIMIT_*` | backend | No |

## Agent instruction on missing items
Whenever an item above is needed, the agent must say: **NEEDED FROM YOU → item → why → how to get it → where to put it**, then continue with any unblocked work using placeholders/mocks.
