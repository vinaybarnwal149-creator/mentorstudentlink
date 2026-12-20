# MentorLink — Production Deployment Checklist

## Live URLs
- **Frontend (Vercel):** `https://mentorlink-frontend.vercel.app` (Project: `vinay-8fab/mentorlink-frontend`, Root Directory: `frontend`)
- **Backend (Railway):** `https://mentorlink-backend-production.up.railway.app` (Project: `mentorlink-backend`, Root Directory: `backend`, Health: `/health`)
- **GitHub Repository:** `https://github.com/vinaybarnwal149-creator/mentorstudentlink`

## Environment Variables (No Secrets Stored Here)
### Vercel (`mentorlink-frontend` — Production, Preview, Development)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_API_URL` = `https://mentorlink-backend-production.up.railway.app`
- `NEXT_PUBLIC_SOCKET_URL` = `https://mentorlink-backend-production.up.railway.app`
- `NEXT_PUBLIC_APP_URL` = `https://mentorlink-frontend.vercel.app`

### Railway (`mentorlink-backend`)
- `NODE_ENV` = `production`
- `FRONTEND_URL` = `https://mentorlink-frontend.vercel.app`
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `STUN_URLS`, `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` (recommended for strict NATs)
- `SESSION_IDLE_TIMEOUT_MIN`, `SESSION_MAX_HOURS`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`

## Supabase Dashboard Setup
1. **Authentication → URL Configuration**:
   - **Site URL:** `https://mentorlink-frontend.vercel.app`
   - **Redirect URLs:** `https://mentorlink-frontend.vercel.app/**`

## Safe Redeploy Procedure
1. **Push changes to `main`** (`vinaybarnwal149-creator/mentorstudentlink`).
2. **Backend (Railway):**
   - Railway auto-deploys from `main` (Root Directory: `backend`).
   - Verify `https://mentorlink-backend-production.up.railway.app/health` returns `200 {"status":"ok",...}`.
3. **Frontend (Vercel):**
   - Run `cd frontend && npx vercel --prod` (confirm linked project is `vinay-8fab/mentorlink-frontend`; never run `vercel env pull` over `.env.local`).
   - Verify `https://mentorlink-frontend.vercel.app` loads cleanly.
