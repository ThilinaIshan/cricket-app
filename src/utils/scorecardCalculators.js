import { formatOvers, strikeRate, economyRate, splitRunOutRunsBetweenBatsmen } from './helpers'

function addRunsToBattingStat(s, r) {
  const n = Number(r) || 0
  s.runs += n
  if (n === 1) s.singles++
  if (n === 2) s.twos++
  if (n === 3) s.threes++
  if (n === 4) s.fours++
  if (n === 6) s.sixes++
}

/**
 * For dismissals with a credited fielder, resolve to a stable player id.
 * Prefers `ball.fielderId`; falls back to matching `fielderName` on the fielding squad.
 * @param {{ isWicket?: boolean, dismissalType?: string|null, fielderId?: string|null, fielderName?: string }} ball
 * @param {{ id: string, name: string }[]} fieldingPlayers — typically the bowling team's players for this innings.
 * @returns {string|null}
 */
export function resolveFielderPlayerIdForBall(ball, fieldingPlayers) {
  if (!ball?.isWicket || !fieldingPlayers?.length) return null
  if (ball.fielderId && fieldingPlayers.some(p => p.id === ball.fielderId)) return ball.fielderId
  const raw = ball.fielderName?.trim()
  if (!raw) return null
  const exact = fieldingPlayers.find(p => p.name === raw || p.name.trim() === raw)
  if (exact) return exact.id
  const lower = raw.toLowerCase()
  const ci = fieldingPlayers.find(p => p.name.trim().toLowerCase() === lower)
  return ci?.id ?? null
}

/**
 * Count outfield catches per player for one innings (`dismissalType === 'caught'` only).
 * Credits the resolved fielder on the fielding (bowling) team.
 */
export function computeCatchesByPlayerForInnings(balls, fieldingTeam) {
  if (!balls?.length || !fieldingTeam?.players?.length) return []
  const players = fieldingTeam.players
  const map = {}
  for (const ball of balls) {
    if (!ball.isWicket || ball.dismissalType !== 'caught') continue
    const id = resolveFielderPlayerIdForBall(ball, players)
    if (!id) continue
    if (!map[id]) {
      const p = players.find(x => x.id === id)
      map[id] = { playerId: id, playerName: p?.name ?? '?', catches: 0 }
    }
    map[id].catches++
  }
  return Object.values(map).sort((a, b) => b.catches - a.catches)
}

/** Aggregate catches per player across both innings of a match. */
export function computeCatchesByPlayerForMatch(tournament, match) {
  const totals = {}
  for (const key of ['first', 'second']) {
    const inn = match.innings?.[key]
    if (!inn?.balls?.length) continue
    const fieldingTeam = tournament.teams.find(t => t.id === inn.bowlingTeamId)
    if (!fieldingTeam) continue
    for (const row of computeCatchesByPlayerForInnings(inn.balls, fieldingTeam)) {
      if (!totals[row.playerId]) {
        totals[row.playerId] = {
          playerId: row.playerId,
          playerName: row.playerName,
          teamId: fieldingTeam.id,
          teamName: fieldingTeam.name,
          catches: 0,
        }
      }
      totals[row.playerId].catches += row.catches
    }
  }
  return Object.values(totals).sort((a, b) => b.catches - a.catches)
}

/** Tournament leaderboard: total outfield catches per player. */
export function computeTournamentCatchesLeaderboard(tournament) {
  const map = {}
  for (const match of tournament.matches) {
    for (const row of computeCatchesByPlayerForMatch(tournament, match)) {
      if (!map[row.playerId]) {
        map[row.playerId] = {
          playerId: row.playerId,
          playerName: row.playerName,
          teamId: row.teamId,
          teamName: row.teamName,
          catches: 0,
        }
      }
      map[row.playerId].catches += row.catches
    }
  }
  return Object.values(map).sort((a, b) => b.catches - a.catches)
}

/**
 * Compute batting card stats for all batsmen from a balls array.
 * Returns an array of per-batsman stats.
 */
export function computeBattingCard(balls, players) {
  const stats = {}
  const ensure = (playerId) => {
    if (!stats[playerId]) {
      stats[playerId] = {
        playerId,
        runs: 0, balls: 0, dots: 0, singles: 0,
        twos: 0, threes: 0, fours: 0, sixes: 0,
        isOut: false, dismissalType: null, fielderName: '', fielderId: undefined,
      }
    }
    return stats[playerId]
  }

  for (const ball of balls) {
    const strikerId = ball.strikerId
    const nonStrikerId = ball.nonStrikerId

    // Only count bat runs (not extras like wides/leg byes / byes)
    const batRuns = ball.isWide || ball.isLegBye || ball.isBye ? 0 : (Number(ball.runs) || 0)

    let runsToStriker = batRuns
    // Optional: overthrow / additional runs (beyond the 1-run penalty) credited to striker
    if (ball.isWide && (Number(ball.wideRunsToStriker) || 0) > 0) {
      runsToStriker += Number(ball.wideRunsToStriker) || 0
    }
    if (ball.isNoBall && (Number(ball.noBallRunsToStriker) || 0) > 0) {
      runsToStriker += Number(ball.noBallRunsToStriker) || 0
    }
    let runsToNonStriker = 0
    if (
      ball.isWicket &&
      ball.dismissalType === 'run_out' &&
      batRuns > 0 &&
      nonStrikerId
    ) {
      const sp = splitRunOutRunsBetweenBatsmen(
        batRuns,
        ball.dismissedPlayerId,
        strikerId,
        nonStrikerId,
      )
      runsToStriker = sp.strikerRuns
      runsToNonStriker = sp.nonStrikerRuns
    }

    const sStrike = ensure(strikerId)

    // Wides never count as a ball faced. No-balls don't unless the striker scores off the bat (`runs`).
    const ballsFacedThisDelivery =
      (!ball.isWide && !ball.isNoBall) ||
      (ball.isNoBall && (Number(ball.runs) || 0) > 0)
    if (ballsFacedThisDelivery) sStrike.balls++

    addRunsToBattingStat(sStrike, runsToStriker)
    if (runsToStriker === 0 && ballsFacedThisDelivery) sStrike.dots++

    if (runsToNonStriker > 0) {
      const sNs = ensure(nonStrikerId)
      addRunsToBattingStat(sNs, runsToNonStriker)
    }

    if (ball.isWicket && ball.dismissedPlayerId) {
      const out = ensure(ball.dismissedPlayerId)
      out.isOut = true
      out.dismissalType = ball.dismissalType
      out.fielderName = ball.fielderName
      out.fielderId = ball.fielderId
    }
  }

  // Also add batsmen who were in the batting order but faced no balls (e.g. not out, DNB)
  return players.map(p => {
    const s = stats[p.id] ?? {
      playerId: p.id,
      runs: 0, balls: 0, dots: 0, singles: 0,
      twos: 0, threes: 0, fours: 0, sixes: 0,
      isOut: false, dismissalType: null, fielderName: '', fielderId: undefined,
      didBat: false,
    }
    return {
      ...s,
      playerName: p.name,
      strikeRate: strikeRate(s.runs, s.balls),
      didBat: stats[p.id] !== undefined,
    }
  }).filter(s => s.didBat)
}

/**
 * Compute bowling card stats for all bowlers from a balls array.
 */
export function computeBowlingCard(balls, players, ballsPerOver = 6) {
  const stats = {}

  for (const ball of balls) {
    const id = ball.bowlerId
    if (!stats[id]) {
      stats[id] = {
        playerId: id,
        legalBalls: 0, wides: 0, noBalls: 0,
        runsConceded: 0, wickets: 0,
        fours: 0, sixes: 0, dots: 0, maidens: 0,
        overBalls: 0, overRuns: 0,
      }
    }

    const s = stats[id]
    const isLegal = !ball.isWide && !ball.isNoBall

    if (isLegal) {
      s.legalBalls++
      s.overBalls++
    }
    if (ball.isWide) s.wides++
    if (ball.isNoBall) s.noBalls++

    // Runs conceded: bat runs + extras from this bowler
    const runsConceded =
      ball.runs +
      (ball.isWide ? ball.widePenalty : 0) +
      (ball.isNoBall ? ball.noBallPenalty : 0) +
      (ball.isLegBye ? ball.legByeRuns : 0) +
      (ball.isBye ? ball.byeRuns : 0)

    s.runsConceded += runsConceded
    s.overRuns += runsConceded

    if (ball.runs === 4) s.fours++
    if (ball.runs === 6) s.sixes++
    if (runsConceded === 0 && isLegal) s.dots++

    if (ball.isWicket && !['run_out'].includes(ball.dismissalType)) {
      s.wickets++
    }

    // Completed an over
    if (s.overBalls > 0 && s.overBalls % ballsPerOver === 0) {
      if (s.overRuns === 0) s.maidens++
      s.overBalls = 0
      s.overRuns = 0
    }
  }

  return players.map(p => {
    const s = stats[p.id]
    if (!s) return null
    return {
      ...s,
      playerName: p.name,
      overs: formatOvers(s.legalBalls, ballsPerOver),
      economy: economyRate(s.runsConceded, s.legalBalls, ballsPerOver),
    }
  }).filter(Boolean)
}

/**
 * Split innings balls in order into overs: each bucket ends after `ballsPerOver` legal deliveries
 * (wides / no-balls stay in the same over until a full set of legal balls completes it).
 * @returns {{ overNumber: number, balls: object[] }[]}
 */
export function groupInningsBallsIntoOvers(balls, ballsPerOver = 6) {
  if (!balls?.length) return []
  const result = []
  let bucket = []
  let legalInBucket = 0
  let overNumber = 1
  for (const ball of balls) {
    bucket.push(ball)
    if (!ball.isWide && !ball.isNoBall) {
      legalInBucket++
      if (legalInBucket >= ballsPerOver) {
        result.push({ overNumber, balls: bucket })
        bucket = []
        legalInBucket = 0
        overNumber++
      }
    }
  }
  if (bucket.length) {
    result.push({ overNumber, balls: bucket })
  }
  return result
}

/**
 * Compute innings-level summary.
 */
export function computeInningsSummary(balls, ballsPerOver = 6) {
  let totalRuns = 0, wickets = 0, legalBalls = 0
  let wides = 0, noBalls = 0, legByes = 0, byes = 0

  for (const ball of balls) {
    totalRuns +=
      ball.runs +
      (ball.isWide ? ball.widePenalty : 0) +
      (ball.isNoBall ? ball.noBallPenalty : 0) +
      (ball.isLegBye ? ball.legByeRuns : 0) +
      (ball.isBye ? ball.byeRuns : 0)

    if (!ball.isWide && !ball.isNoBall) legalBalls++
    if (ball.isWide) wides++
    if (ball.isNoBall) noBalls++
    if (ball.isLegBye) legByes += ball.legByeRuns
    if (ball.isBye) byes += ball.byeRuns
    if (ball.isWicket) wickets++
  }

  const oversString = formatOvers(legalBalls, ballsPerOver)
  const rr = legalBalls === 0 ? '0.00' : ((totalRuns / (legalBalls / ballsPerOver))).toFixed(2)

  return {
    totalRuns, wickets, legalBalls, oversString,
    runRate: rr,
    extras: { wides, noBalls, legByes, byes, total: wides + noBalls + legByes + byes },
  }
}

/**
 * Returns only the balls belonging to the current (incomplete) over.
 * Works by tracking when each over ends: whenever legalCount hits a
 * multiple of ballsPerOver, the next over starts at the following index.
 */
export function currentOverBalls(balls, ballsPerOver = 6) {
  let legalCount = 0
  let overStartIdx = 0

  for (let i = 0; i < balls.length; i++) {
    if (!balls[i].isWide && !balls[i].isNoBall) {
      legalCount++
      if (legalCount % ballsPerOver === 0) {
        overStartIdx = i + 1
      }
    }
  }

  return balls.slice(overStartIdx)
}

/**
 * Aggregate batting + bowling stats for every player across all matches
 * in a tournament. Returns { batting: [...], bowling: [...] } sorted by runs/wickets.
 */
export function computeTournamentLeaderboards(tournament) {
  const battingMap = {}
  const bowlingMap = {}

  for (const match of tournament.matches) {
    const innings = [match.innings?.first, match.innings?.second].filter(Boolean)
    for (const inn of innings) {
      if (!inn?.balls?.length) continue
      const battingTeam = tournament.teams.find(t => t.id === inn.battingTeamId)
      const bowlingTeam = tournament.teams.find(t => t.id === inn.bowlingTeamId)

      if (battingTeam) {
        for (const row of computeBattingCard(inn.balls, battingTeam.players)) {
          if (!battingMap[row.playerId]) {
            battingMap[row.playerId] = {
              playerId: row.playerId, playerName: row.playerName,
              teamId: battingTeam.id, teamName: battingTeam.name,
              innings: 0, runs: 0, balls: 0, dots: 0, singles: 0,
              twos: 0, threes: 0, fours: 0, sixes: 0, outs: 0, highScore: 0,
            }
          }
          const s = battingMap[row.playerId]
          s.innings++
          s.runs += row.runs
          s.balls += row.balls
          s.dots += row.dots
          s.singles += row.singles
          s.twos += row.twos
          s.threes += row.threes
          s.fours += row.fours
          s.sixes += row.sixes
          if (row.isOut) s.outs++
          if (row.runs > s.highScore) s.highScore = row.runs
        }
      }

      if (bowlingTeam) {
        for (const row of computeBowlingCard(inn.balls, bowlingTeam.players, match.ballsPerOver)) {
          if (!bowlingMap[row.playerId]) {
            bowlingMap[row.playerId] = {
              playerId: row.playerId, playerName: row.playerName,
              teamId: bowlingTeam.id, teamName: bowlingTeam.name,
              innings: 0, legalBalls: 0, runsConceded: 0, wickets: 0,
              maidens: 0, fours: 0, sixes: 0, wides: 0, noBalls: 0,
              bestWickets: 0, bestRuns: null,
            }
          }
          const s = bowlingMap[row.playerId]
          s.innings++
          s.legalBalls += row.legalBalls
          s.runsConceded += row.runsConceded
          s.wickets += row.wickets
          s.maidens += row.maidens
          s.fours += row.fours
          s.sixes += row.sixes
          s.wides += row.wides
          s.noBalls += row.noBalls
          if (
            row.wickets > s.bestWickets ||
            (row.wickets === s.bestWickets && (s.bestRuns === null || row.runsConceded < s.bestRuns))
          ) {
            s.bestWickets = row.wickets
            s.bestRuns = row.runsConceded
          }
        }
      }
    }
  }

  const defaultBpo = tournament.defaultBallsPerOver || 6

  const batting = Object.values(battingMap).map(s => ({
    ...s,
    average: s.outs > 0 ? (s.runs / s.outs).toFixed(1) : (s.runs > 0 ? 'N/O' : '—'),
    strikeRate: strikeRate(s.runs, s.balls),
  })).sort((a, b) => b.runs - a.runs)

  const bowling = Object.values(bowlingMap).map(s => ({
    ...s,
    overs: formatOvers(s.legalBalls, defaultBpo),
    economy: economyRate(s.runsConceded, s.legalBalls, defaultBpo),
    average: s.wickets > 0 ? (s.runsConceded / s.wickets).toFixed(1) : '—',
    bestFigures: s.bestRuns !== null ? `${s.bestWickets}/${s.bestRuns}` : '—',
  })).sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)

  return { batting, bowling }
}

/**
 * Get per-match batting and bowling stats for a specific player,
 * along with innings context (who they played against, etc.).
 */
export function computePlayerMatchHistory(tournament, playerId) {
  const history = []

  for (const match of tournament.matches) {
    const teamA = tournament.teams.find(t => t.id === match.teamAId)
    const teamB = tournament.teams.find(t => t.id === match.teamBId)
    let batting = null
    let bowling = null

    const innings = [match.innings?.first, match.innings?.second].filter(Boolean)
    for (const inn of innings) {
      if (!inn?.balls?.length) continue
      const battingTeam = tournament.teams.find(t => t.id === inn.battingTeamId)
      const bowlingTeam = tournament.teams.find(t => t.id === inn.bowlingTeamId)

      if (battingTeam?.players.some(p => p.id === playerId)) {
        const rows = computeBattingCard(inn.balls, battingTeam.players)
        const row = rows.find(r => r.playerId === playerId)
        if (row) batting = { ...row, againstTeam: bowlingTeam?.name ?? '?' }
      }
      if (bowlingTeam?.players.some(p => p.id === playerId)) {
        const rows = computeBowlingCard(inn.balls, bowlingTeam.players, match.ballsPerOver)
        const row = rows.find(r => r.playerId === playerId)
        if (row) bowling = { ...row, againstTeam: battingTeam?.name ?? '?' }
      }
    }

    let fielding = null
    for (const inn of innings) {
      if (!inn?.balls?.length) continue
      const bowlingTeam = tournament.teams.find(t => t.id === inn.bowlingTeamId)
      if (!bowlingTeam?.players.some(p => p.id === playerId)) continue
      if (!fielding) fielding = { catches: 0 }
      for (const ball of inn.balls) {
        if (ball.dismissalType === 'caught' && resolveFielderPlayerIdForBall(ball, bowlingTeam.players) === playerId) {
          fielding.catches++
        }
      }
    }

    if (batting || bowling || fielding !== null) {
      history.push({
        matchId: match.id,
        matchName: match.name,
        status: match.status,
        result: match.result ?? null,
        teamA: teamA?.name, teamB: teamB?.name,
        batting, bowling,
        fielding,
      })
    }
  }

  return history
}
