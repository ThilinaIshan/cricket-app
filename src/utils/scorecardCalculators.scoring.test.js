import { describe, expect, it } from 'vitest'
import {
  computeInningsSummary,
  computeBattingCard,
  computeBowlingCard,
  groupInningsBallsIntoOvers,
  computeTournamentLeaderboards,
} from './scorecardCalculators'

const IDS = { s: 'p-striker', ns: 'p-ns', b: 'p-bowler' }

const playersBat = [
  { id: IDS.s, name: 'Striker' },
  { id: IDS.ns, name: 'NonStriker' },
]

const playersBowl = [{ id: IDS.b, name: 'Bowler' }]

function baseBall(overrides = {}) {
  return {
    id: `ball-${Math.random().toString(36).slice(2)}`,
    strikerId: IDS.s,
    nonStrikerId: IDS.ns,
    bowlerId: IDS.b,
    runs: 0,
    isWide: false,
    widePenalty: 1,
    wideRunsToStriker: 0,
    isNoBall: false,
    noBallPenalty: 1,
    noBallRunsToStriker: 0,
    isLegBye: false,
    legByeRuns: 0,
    isBye: false,
    byeRuns: 0,
    isWicket: false,
    dismissalType: null,
    dismissedPlayerId: null,
    ...overrides,
  }
}

function rowBat(id, rows) {
  return rows.find((r) => r.playerId === id)
}

describe('§5 regression — innings summary + grouping', () => {
  it('dot: legal ball, total 0', () => {
    const balls = [baseBall({ runs: 0 })]
    const s = computeInningsSummary(balls, 6)
    expect(s.totalRuns).toBe(0)
    expect(s.legalBalls).toBe(1)
  })

  it('single run off bat', () => {
    const s = computeInningsSummary([baseBall({ runs: 1 })], 6)
    expect(s.totalRuns).toBe(1)
    expect(s.legalBalls).toBe(1)
  })

  it('five runs off bat (odd — strike rotation handled in LiveScoring commitBall)', () => {
    const s = computeInningsSummary([baseBall({ runs: 5 })], 6)
    expect(s.totalRuns).toBe(5)
    expect(s.legalBalls).toBe(1)
    const striker = rowBat(IDS.s, computeBattingCard([baseBall({ runs: 5 })], playersBat))
    expect(striker.runs).toBe(5)
    expect(striker.balls).toBe(1)
    const [b] = computeBowlingCard([baseBall({ runs: 5 })], playersBowl, 6)
    expect(b.runsConceded).toBe(5)
  })

  it('wide with additional runs only in penalty', () => {
    const balls = [baseBall({ isWide: true, runs: 0, widePenalty: 3, wideRunsToStriker: 0 })]
    const s = computeInningsSummary(balls, 6)
    expect(s.totalRuns).toBe(3)
    expect(s.legalBalls).toBe(0)
  })

  it('groupInningsBallsIntoOvers: wide + 6 legal closes over; next legal starts over 2', () => {
    const balls = [
      baseBall({ isWide: true, widePenalty: 1 }),
      ...Array.from({ length: 6 }, () => baseBall({ runs: 0 })),
      baseBall({ runs: 1 }),
    ]
    const groups = groupInningsBallsIntoOvers(balls, 6)
    expect(groups.length).toBe(2)
    expect(groups[0].balls.length).toBe(7)
    expect(groups[1].balls.length).toBe(1)
  })
})

describe('§5 regression — batting (wide credit, run-out split)', () => {
  it('wide + credit extra to striker', () => {
    const balls = [
      baseBall({
        isWide: true,
        runs: 0,
        widePenalty: 3,
        wideRunsToStriker: 2,
      }),
    ]
    const rows = computeBattingCard(balls, playersBat)
    const striker = rowBat(IDS.s, rows)
    expect(striker.runs).toBe(2)
    expect(striker.balls).toBe(0)
  })

  it('no ball + credit extra to striker', () => {
    const balls = [
      baseBall({
        isNoBall: true,
        runs: 0,
        noBallPenalty: 4,
        noBallRunsToStriker: 3,
      }),
    ]
    const striker = rowBat(IDS.s, computeBattingCard(balls, playersBat))
    expect(striker.runs).toBe(3)
    expect(striker.balls).toBe(0)
  })

  it('no ball + runs off bat counts one ball faced', () => {
    const balls = [
      baseBall({
        isNoBall: true,
        runs: 4,
        noBallPenalty: 1,
        noBallRunsToStriker: 0,
      }),
    ]
    const striker = rowBat(IDS.s, computeBattingCard(balls, playersBat))
    expect(striker.runs).toBe(4)
    expect(striker.balls).toBe(1)
  })

  it('run out striker: all runs to striker', () => {
    const balls = [
      baseBall({
        runs: 2,
        isWicket: true,
        dismissalType: 'run_out',
        dismissedPlayerId: IDS.s,
      }),
    ]
    const rows = computeBattingCard(balls, playersBat)
    expect(rowBat(IDS.s, rows).runs).toBe(2)
    // Non-striker may be omitted from card until they face a ball
    expect(rowBat(IDS.ns, rows)).toBeUndefined()
  })

  it('run out non-striker: split runs', () => {
    const balls = [
      baseBall({
        runs: 2,
        isWicket: true,
        dismissalType: 'run_out',
        dismissedPlayerId: IDS.ns,
      }),
    ]
    const rows = computeBattingCard(balls, playersBat)
    expect(rowBat(IDS.s, rows).runs).toBe(1)
    expect(rowBat(IDS.ns, rows).runs).toBe(1)
  })
})

describe('§5 regression — bowling (run-out wicket not credited)', () => {
  it('run out: runs conceded, wickets unchanged', () => {
    const balls = [
      baseBall({
        runs: 2,
        isWicket: true,
        dismissalType: 'run_out',
        dismissedPlayerId: IDS.s,
      }),
    ]
    const [b] = computeBowlingCard(balls, playersBowl, 6)
    expect(b.runsConceded).toBe(2)
    expect(b.wickets).toBe(0)
  })

  it('bowled: wicket credited', () => {
    const balls = [
      baseBall({
        runs: 0,
        isWicket: true,
        dismissalType: 'bowled',
        dismissedPlayerId: IDS.s,
      }),
    ]
    const [b] = computeBowlingCard(balls, playersBowl, 6)
    expect(b.wickets).toBe(1)
  })
})

describe('read-only views — leaderboards from balls', () => {
  it('aggregates completed innings across matches', () => {
    const tid = 'team-a'
    const tournament = {
      defaultBallsPerOver: 6,
      teams: [
        { id: tid, name: 'A', players: [{ id: 'b1', name: 'B1' }, { id: 'b2', name: 'B2' }] },
        { id: 'team-b', name: 'B', players: [{ id: 'x', name: 'X' }] },
      ],
      matches: [
        {
          ballsPerOver: 6,
          innings: {
            first: {
              battingTeamId: tid,
              bowlingTeamId: 'team-b',
              balls: [
                {
                  id: '1',
                  strikerId: 'b1',
                  nonStrikerId: 'b2',
                  bowlerId: 'x',
                  runs: 10,
                  isWide: false,
                  widePenalty: 1,
                  wideRunsToStriker: 0,
                  isNoBall: false,
                  noBallPenalty: 1,
                  noBallRunsToStriker: 0,
                  isLegBye: false,
                  legByeRuns: 0,
                  isBye: false,
                  byeRuns: 0,
                  isWicket: false,
                  dismissalType: null,
                  dismissedPlayerId: null,
                },
              ],
            },
          },
        },
      ],
    }
    const { batting } = computeTournamentLeaderboards(tournament)
    const top = batting[0]
    expect(top.playerId).toBe('b1')
    expect(top.runs).toBe(10)
  })
})
