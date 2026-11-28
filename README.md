# AdRadar AI

Spot running Meta ads and 14-day breakout TikTok / YouTube Shorts videos for any product, get an AI teardown (hook, transcript, storyboard, angle, pain points, offer) and turn it into a ready-to-shoot creative brief. Save winners to swipe boards.

Spec: v2.1 (Phase 1). Stack: Next.js 15 (App Router) · Supabase (Postgres + Auth) · Gemini · Apify · ScrapeCreators · YouTube Data API v3 · Cloudflare R2 · Vercel.

## Run locally

```bash
cp .env.example .env.local   # fill values
npm install
npm run dev
```

Apply `supabase/migrations/*.sql` to a fresh Supabase project (SQL editor or Management API), then set Auth → `disable_signup = true` (signups go through `/api/signup`).

Admin accounts (`ADMIN_EMAILS`) cannot self-register. Create each one once with the service key, then sign in via **Forgot password** on `/login`:

```bash
curl -X POST "$NEXT_PUBLIC_SUPABASE_URL/auth/v1/admin/users" -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" -H "Content-Type: application/json" \
  -d '{"email":"owner@example.com","password":"'"$(openssl rand -hex 24)"'","email_confirm":true}'
```

## Data sources & cost guards

| Platform | Primary | Fallback | Guard |
|---|---|---|---|
| Meta ads | Apify `igolaizola~facebook-ad-library-scraper` | — | `maxTotalChargeUsd=0.1` per run |
| TikTok | ScrapeCreators keyword search | Apify `clockworks~tiktok-scraper` | switch to fallback when remaining credits ≤ `SC_MIN_CREDITS` or on error |
| YouTube Shorts | Data API v3 (`search.list` + `videos.list`) | — | ~200 units/search, 10k/day quota |

- All results cached 48 h per `(platform, query, country)` and shared across users; cache hits cost no credit.
- `DAILY_SPEND_CAP_USD` stops new paid calls once today's recorded spend reaches the cap.
- Credits are consumed atomically (`consume_credit`) and refunded on failure (`refund_credit`).
- `/admin` is visible only to `ADMIN_EMAILS` (others get 404).
