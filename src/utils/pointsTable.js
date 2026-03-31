import { computeInningsSummary } from './scorecardCalculators'

/** League points: win = 2, tie/draw = 1 each, loss = 0 (same idea as IPL/group stages). */
export const POINTS_WIN = 2
export const POINTS_TIE_EACH = 1

/**
 * Net Run Rate (tournament cumulative):
 *   NRR = (total runs scored / total overs faced) − (total runs conceded / total overs bowled)
 * Overs are decimal: legalBalls ÷ ballsPerOver (per match).
 * Only completed matches with a result count for points; NRR uses all innings in those matches.
 *
 * @param {{ teams: { id: string, name: string }[], matches: unknown[] }} tournament
 * @returns {Array<{
 *   teamId: string,
 *   teamName: string,
 *   played: number,
 *   won: number,
 *   lost: number,
 *   tied: number,
 *   points: number,
 *   runsFor: number,
 *   runsAgainst: number,
 *   oversFor: number,
 *   oversAgainst: number,
 *   nrr: number,
 *   nrrDisplay: string,
 * }>}
 */
export function computeTournamentPointsTable(tournament) {
  const teams = tournament?.teams ?? []
  const byId = Object.fromEntries(
    teams.map((t) => [
      t.id,
      {
        teamId: t.id,
        teamName: t.name,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        points: 0,
        runsFor: 0,
        runsAgainst: 0,
        oversFor: 0,
        oversAgainst: 0,
      },
    ]),
  )

  for (const m of tournament.matches ?? []) {
    if (m.status !== 'completed' || !m.result) continue

    const tidA = m.teamAId
    const tidB = m.teamBId
    if (!byId[tidA] || !byId[tidB]) continue

    for (const key of ['first', 'second']) {
      const inn = m.innings?.[key]
      if (!inn?.balls?.length) continue
      const bpo = Number(m.ballsPerOver) || 6
      const s = computeInningsSummary(inn.balls, bpo)
      const overs = s.legalBalls > 0 ? s.legalBalls / bpo : 0

      const batter = inn.battingTeamId
      const bowler = inn.bowlingTeamId
      if (byId[batter]) {
        byId[batter].runsFor += s.totalRuns
        byId[batter].oversFor += overs
      }
      if (byId[bowler]) {
        byId[bowler].runsAgainst += s.totalRuns
        byId[bowler].oversAgainst += overs
      }
    }

    byId[tidA].played += 1
    byId[tidB].played += 1

    const r = m.result
    if (r.type === 'tie') {
      byId[tidA].tied += 1
      byId[tidB].tied += 1
      byId[tidA].points += POINTS_TIE_EACH
      byId[tidB].points += POINTS_TIE_EACH
    } else if (r.type === 'win' && r.winnerId) {
      const w = r.winnerId
      const loser = w === tidA ? tidB : tidA
      if (byId[w]) {
        byId[w].won += 1
        byId[w].points += POINTS_WIN
      }
      if (byId[loser]) byId[loser].lost += 1
    }
  }

  const rows = teams.map((t) => {
    const row = byId[t.id]
    let nrr = 0
    if (row.oversFor > 0 && row.oversAgainst > 0) {
      nrr = row.runsFor / row.oversFor - row.runsAgainst / row.oversAgainst
    } else if (row.oversFor > 0 && row.oversAgainst === 0) {
      nrr = row.runsFor / row.oversFor
    } else if (row.oversFor === 0 && row.oversAgainst > 0) {
      nrr = -row.runsAgainst / row.oversAgainst
    }

    const nrrDisplay = (nrr >= 0 ? '+' : '') + nrr.toFixed(3)

    return {
      ...row,
      nrr,
      nrrDisplay,
    }
  })

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points
    if (b.nrr !== a.nrr) return b.nrr - a.nrr
    return a.teamName.localeCompare(b.teamName)
  })

  return rows
}
