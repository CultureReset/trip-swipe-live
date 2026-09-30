# trip-swipe-live

GCR Trip Swipe: a phone-style web app for swiping through Gulf Coast places, saving them, and planning trips.

## What it is

A React progressive web app for visitors. They swipe cards for stays, food, nightlife, shopping and activities, save favourites to a list, build itineraries, join groups, and open a business page. All business data is fetched from the Gulf Coast Radar API; the app has no database of its own.

## How it works

- `index.html` -> `src/main.jsx` -> `src/App.jsx`, which sets up `react-router-dom` routes: `/` (Landing), `/auth`, `/reset`, `/join`, `/privacy`, `/terms`, `/review/:slug`, `/swipe/:category`, and sign-in-only pages `/setup/*`, `/home`, `/business/:slug`, `/list`, `/building`, `/itinerary`, `/profile`, `/groups`, `/group/:slug`. A `RequireAuth` wrapper checks for a stored access token.
- `src/services/gcrApi.js`: calls `<API base>/api/gcr/...` (`entities`, `entity/<slug>`, `live-now`, children and search) and maps entity types into the categories stay, food, nightlife, shopping and activities. It also reads the TripSwipe promo, sponsored and settings endpoints under `/api/admin/tripswipe/`.
- `src/pages/Auth.jsx`: sign-up, sign-in, password reset and phone verification against `/api/tourist-auth/...`. `src/context/AppContext.jsx` holds app state and makes authenticated calls (for example tourist preferences).
- `src/services/supabaseAuth.js`: optional Supabase client, created only if both Supabase env vars are set.
- `src/App.jsx` also posts a page-view record to `/api/gcr/track` on each route change.
- `src/data/mockBusinesses.js` supplies the category list used by Home and Swipe. `src/components/` holds SwipeCard (`react-tinder-card`), BottomNav, LocationPicker and InstallBanner. `vite-plugin-pwa` makes it installable.
- `vercel.json` rewrites everything to `index.html` and also maps `/admin` and `/login` to files that are not in this repo.

## Run it

```bash
npm install        # .npmrc sets legacy-peer-deps
npm run dev        # Vite dev server
npm run build      # production build to dist/
npm run lint
```

Optional environment variables (all read at build time by Vite):

- `VITE_API_BASE`: API host; defaults to `https://gcr-api-gules.vercel.app`.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`: enable the optional Supabase auth client; empty by default.

`npm test` runs Playwright, but the repo contains no test files. The app needs its API host to be reachable to show real businesses.

## Status

In use: the most complete and most recently updated real app among these repos (last commit June 2026), though whether its API host is currently live was not checked.

## Where it fits

```mermaid
flowchart LR
    tourist([Visitor's phone]) --> app["trip-swipe-live<br/>React + Vite PWA"]
    app -- "/api/gcr/entities, /entity/slug,<br/>/live-now, /tourist-auth/*" --> api["gcr-api-gules.vercel.app<br/>(VITE_API_BASE)"]
    app -- "/api/gcr/track<br/>(page views)" --> track["cybercheck-api-database<br/>.vercel.app"]
    app -. "optional auth" .-> sb["Supabase<br/>(VITE_SUPABASE_URL)"]
    api --> db[("CyberCheck database")]
```

The database box is inferred from the API family these repos share, not from code in this repo.

## Related repos

- gcr-tripswipe, trip-swipe- and gcr-trip-swipe: other CultureReset repos with similar names, likely older copies; not compared.
- cybercheck-api-database: receives the page-view tracking calls (and some business-detail calls when `VITE_API_BASE` is unset).
- gar-profiles- and circle-boats-main-: use the same API family for business data.
- Data: an export of the business records this app displays.
