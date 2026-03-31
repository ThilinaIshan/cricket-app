import { describe, expect, it } from 'vitest'
import { computeTournamentPointsTable, POINTS_WIN } from './pointsTable'

describe('points table §3.8', () => {
  it('only completed matches with result contribute', () => {
    const t = {
      teams: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
      matches: [
        {
          status: 'live',
          teamAId: 'a',
          teamBId: 'b',
          innings: {},
        },
        {
          status: 'completed',
          teamAId: 'a',
          teamBId: 'b',
          result: { type: 'win', winnerId: 'a' },
          innings: {
            first: {
              battingTeamId: 'a',
              bowlingTeamId: 'b',
              balls: [{ runs: 50, isWide: false, isNoBall: false }],
            },
            second: {
              battingTeamId: 'b',
              bowlingTeamId: 'a',
              balls: [{ runs: 40, isWide: false, isNoBall: false }],
            },
          },
        },
      ],
    }
    const rows = computeTournamentPointsTable(t)
    const byId = Object.fromEntries(rows.map((r) => [r.teamId, r]))
    expect(byId.a.played).toBe(1)
    expect(byId.b.played).toBe(1)
    expect(byId.a.points).toBe(POINTS_WIN)
  })
})
