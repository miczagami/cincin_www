# Site screenshots

`public/screens/*.webp` are real screenshots of the app (`cincin_frontend`) running against a local
API (`cincin_backend`). They are not mockups. These scripts rebuild them.

The data is local and invented. The scripts rename the seed's real-brand bottles to made-up ones
(the ABAC audit flagged real brands on app screens as implying a sponsorship) and give the seed
players first names. They also mark every tasting note as AI-written, as production's are. Never
run `prep.sql` against a real database.

## Run

1. Postgres with an empty `cincin` database. In `cincin_backend`: `.env` from `.env.example`
   with a `JWT_SECRET`, `CRON_ENABLED=false` and high rate limits, then
   `npx prisma migrate reset --force --skip-seed && node prisma/seed.js`.
2. `psql … -f prep.sql`, then start the API (`npm start`, port 4000).
3. In `cincin_frontend`: `npx vite --port 3000`.
4. Here: `node all.mjs` (plays two clubs' worth of real games through the API and backdates them),
   then `node live.mjs` (open lobbies; they close after 10 minutes, so capture straight away).
5. `DSF=2 OUT=final ONLY=scan-confirm,setup-2,open,lobby,club,season-end,palate-2,wrapped,results,play node shots.cjs`
   (`shots.cjs` starts the in-progress game itself, just before it captures the play screen),
   then `python3 convert.py`.
6. Before using a capture, look at it. Then update `ids.json`'s `lastGame` to a completed game
   whose results read well.

## Known app bugs these scripts work around

- The club standings show "↓NaN" on every row because the API sends no `rankChange`.
  `shots.cjs` fills in 0, which is how the screen looks once that's fixed.
- The Palate Profile lists the same category as both a strength and a weakness when a player has
  few categories, so the site shows the profile's trend and wheel, not those lists.
- The home screen cuts off "Join with Code" on a 390px-wide phone, so the site doesn't use it.
