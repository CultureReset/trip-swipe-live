# trip-swipe-live

The deployed Trip Swipe app for Gulf Coast Radar: swipe through local businesses as cards, see what is happening now, and save picks for your trip.

React and Vite on Vercel, reading every business from the Gulf Coast Radar API. It is the cleaned-up successor to [`trip-swipe-`](https://github.com/CultureReset/trip-swipe-), without the data scripts. Last changed June 4, 2026, when it was changed to load every business instead of the first 50.

## How it works

- Businesses come from the API; ones without images are left out of the deck.
- "Happening Now" cards show live status.
- `vercel.json` routes `/admin` and `/login` to static admin pages and everything else to the app.

## Run it

```bash
npm install
npm run dev
npm run build
npm test          # Playwright tests
```

`unified-db-integration` is the branch that points it at the unified database.
