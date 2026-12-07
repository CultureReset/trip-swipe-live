# trip-swipe-live

## What it is
The deployed Trip Swipe app for Gulf Coast Radar (GCR): a React 19 / Vite progressive web app where tourists swipe through local businesses as cards, save picks, and build a trip itinerary.

## What it does
- Landing, sign up and sign in (email and phone verification), password reset, and a setup questionnaire for trip preferences.
- Swipe decks by category (stay, food, nightlife, shopping, activities) with a "live now" feed, saves and super-likes, a My List page and an itinerary builder.
- Business detail pages, community photo upload (`/review/:slug`), and group trips with invite links (`/join`, `/groups`, `/group/:slug`).
- Optional location sharing and an install-to-home-screen banner.

## Status
Live and deployed to Vercel. The only recent commits (2026-11-11) are README-only. The code itself last changed in June 2026 (load all businesses instead of capping at 50).

## Where it fits
Front end of the Gulf Coast Radar tourist product. It holds no data of its own: businesses, auth and groups all come from the GCR API (`/api/gcr/*`, `/api/tourist/*`, `/api/tourist-auth/*`, `/api/admin/tripswipe/*`). It is the cleaned-up successor to `trip-swipe-` (no data scripts). Not part of the A NEXT GENT (NODE) box stack.

## How it works
- `src/config.js` reads the API base and Supabase settings from Vite env vars.
- `src/services/gcrApi.js` fetches entities and maps raw entity types and tags into five categories, then computes distance and formats address and happy-hour data.
- `src/services/supabaseAuth.js` wraps Supabase email/password auth; the tourist-auth endpoints handle phone verification and resets.
- `src/context/AppContext.jsx` holds session state (tourist profile, saves, super-likes, itinerary, seen slugs, location) and mirrors it to localStorage under `gcr_*` keys, syncing with the API when signed in.
- `src/App.jsx` defines the routes; most pages sit behind a `RequireAuth` wrapper.
- `vercel.json` rewrites everything to `index.html` except `/admin` and `/login`, which point at static pages.

## What's inside
- `src/pages/` Landing, Auth, Home, Swipe, BusinessDetail, MyList, Itinerary, Building, Profile, Groups, Group, Invite, Privacy, Terms, Setup, Reset, ReviewUpload.
- `src/components/` BottomNav, InstallBanner, LocationPicker, SwipeCard.
- `src/services/` gcrApi, supabaseAuth, location service.
- `src/data/mockBusinesses.js` mock data.
- `public/` icons only. Config: `vite.config.js`, `vercel.json`, `eslint.config.js`, `.npmrc`.

## Run / deploy
```bash
npm install
npm run dev
npm run build
```
Env var names: `VITE_API_BASE`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`. Deployed through Vercel.

## Last month
2026-11-11: README-only commits. Branches on the remote: `main`, `unified-db-integration` (points the app at the unified database), and `claude/repo-code-analysis-y4n1k7`.

## Gaps and risks
- `package.json` references Playwright tests, but no tests are tracked.
- `vercel.json` routes `/admin` and `/login` to static pages (`/admin/index.html`, `/admin/login.html`) that are not in the repo.
- Analytics posts to a default URL on a separate cybercheck API service; confirm that is intended.
- Access tokens live in localStorage (`gcr_access_token`), and a postMessage handler stores a token, so check origin validation.
- No committed secrets found by path; the Supabase key is read from env.
