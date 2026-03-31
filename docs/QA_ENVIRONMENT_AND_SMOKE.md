# QA: environments and release smoke

Use this before deep regression or a release candidate. **Owner** = initials + date when executed.

## Browser and viewport matrix

| Browser      | Desktop | Mobile width (375px) | Dark theme spot-check | Owner / date |
|-------------|---------|----------------------|------------------------|--------------|
| Chrome      | ☐       | ☐                    | ☐                      |              |
| Edge/Firefox| ☐       | ☐                    | ☐                      |              |

**Pages to spot-check dark theme:** Dashboard (`/`), Live Scoring (`…/score`), Tournament Stats (`…/stats`).

## Backend / API modes

| Mode            | How to simulate                         | Expected behaviour |
|-----------------|-----------------------------------------|--------------------|
| API available   | `cricket-api` + Mongo running; Vite dev | Wizard **Create Tournament** saves, navigates to `/tournaments/:id`. |
| API unavailable | Stop API or wrong `API_PROXY_TARGET`    | Wizard shows alert: *Could not save the tournament to the database…*; user **stays** on wizard; no navigation to new tournament. |

Proxy target defaults to `http://localhost:3001` (see `vite.config.js` / `API_PROXY_TARGET`).

## Release smoke (blocker gate, ~15–20 min)

| # | Step | Pass | Owner / date |
|---|------|------|--------------|
| 1 | Open `/` — list loads; **New tournament** link works. | ☐ | |
| 2 | Wizard: minimal tournament (name, ≥2 teams, players, ≥1 match) → **Create** → lands on tournament detail. | ☐ | |
| 3 | Open a match → **Live scoring** → record one legal run; score and batter strip update. | ☐ | |
| 4 | Open **Scorecard** for same match; totals match live scorer. | ☐ | |
| 5 | Open **Tournament stats**; generate **PDF**; file opens without error. | ☐ | |

**Smoke fails:** do not promote build until P1 fixed (wrong totals, data loss, PDF crash, cannot finish match).

## Reference

- Master scenarios and single-flow cases: [QA_MANUAL_SUITES.md](./QA_MANUAL_SUITES.md)
- Automated checks: `npm run test` (covers §3.2 wizard guards, §3.6/§5 scoring, §3.8 points, §3.9 PDF spotlight row)
