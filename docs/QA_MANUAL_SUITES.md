# QA manual suites (single-flow and read-only)

Run **`npm run test`** first (19 automated cases: wizard guards, run-out split, innings/scoring, points table, PDF spotlight shape). Then execute this checklist in the browser. Check **Pass** and note **Owner / date**.

## §3.1 Dashboard (`/`)

- [ ] Empty vs non-empty tournament list
- [ ] **New tournament** → `/tournaments/new`
- [ ] Tournament card → correct `tournamentId` in URL

## §3.2 Wizard (`/tournaments/new`)

- [ ] Step 0: **Next** disabled when name empty; enabled with name
- [ ] Step 1: **Next** disabled with &lt; 2 teams; add/remove teams
- [ ] Step 2: Add players per team
- [ ] Step 3: Add at least one fixture; pairing valid
- [ ] **Create Tournament**: navigates to `/tournaments/:id`; tournament on dashboard
- [ ] **API off**: alert, no navigation, remains on wizard

## §3.3 Tournament detail (`/tournaments/:tournamentId`)

- [ ] Teams and matches visible; team + match links work
- [ ] Start / continue match → live scoring or expected blocker

## §3.4 Team detail

- [ ] Player list; add player; link to player stats

## §3.5 Match detail

- [ ] Status display; links to Live Scoring and Scorecard

## §3.6 Live scoring (deep)

**Core:** dot, 1–6; boundaries; **Undo**; over complete → change bowler.

**Extras:** Wide / No ball (0–6 additional); **credit runs to striker** on/off; Leg bye; Bye.

**Wickets:** dismissal types; fielder where needed; new batsman.

**Run out:** completed runs 1–6; team total; batter split; bowler runs ↑, **no** bowling wicket credit.

**Chase:** 2nd innings target / need / req RR; win on reaching target.

**Super over:** tied flow; SO innings 1 & 2; complete match.

**Last man:** flows and max wickets messaging.

**UI:** striker / non-striker / bowler live figures; horizontal ball-by-ball by over.

**Change striker / ends:** modal; next balls attributed to correct striker.

## §3.7 Scorecard

- [ ] Batting, bowling, extras match live data for same innings
- [ ] Super over block if applicable

## §3.8 Points table (`/points`)

- [ ] Rows after completed matches; empty state when none

## §3.9 Tournament stats + PDF

- [ ] Leaderboards sensible vs completed matches
- [ ] PDF: spotlight table last row is **Completed** (no “IT solution provider” row)
- [ ] PDF opens in Chrome + one other browser

## §3.10 Player stats

- [ ] Aggregates for player in multiple matches

## Cross-cutting

- [ ] Refresh mid-innings: state consistent (with API on)
- [ ] Double **Confirm** on modals: no duplicate balls
- [ ] Invalid deep link IDs: graceful message

## §5 Regression matrix (sign when full pass on one baseline match)

| Ball type | Team runs | Legal count | Striker balls | Bowler runs | Bowler wkts | Pass |
|-----------|-----------|------------|---------------|-------------|-------------|------|
| Dot | | | | | | ☐ |
| 1–3 | | | | | | ☐ |
| 4 / 6 | | | | | | ☐ |
| Wide +0 extra | | | | | | ☐ |
| Wide +N, credit off | | | | | | ☐ |
| Wide +N, credit on | | | | | | ☐ |
| No ball (same 3) | | | | | | ☐ |
| Leg bye / Bye | | | | | | ☐ |
| Wicket (non–run out) | | | | | | ☐ |
| Run out 0 runs | | | | | | ☐ |
| Run out + runs | | | | | | ☐ |

Fill cells during exploratory pass or trust automated tests in `src/utils/__tests__/`.
