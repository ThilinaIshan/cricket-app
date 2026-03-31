/** Format legal balls into overs string, e.g. 18.3 */
export function formatOvers(legalBalls, ballsPerOver = 6) {
  const overs = Math.floor(legalBalls / ballsPerOver)
  const remaining = legalBalls % ballsPerOver
  return remaining === 0 ? `${overs}` : `${overs}.${remaining}`
}

/** Calculate strike rate: runs / balls * 100 */
export function strikeRate(runs, balls) {
  if (balls === 0) return 0
  return ((runs / balls) * 100).toFixed(1)
}

/** Calculate economy rate: runs / overs */
export function economyRate(runs, legalBalls, ballsPerOver = 6) {
  if (legalBalls === 0) return '0.00'
  const overs = legalBalls / ballsPerOver
  return (runs / overs).toFixed(2)
}

/** Format run rate: runs / overs */
export function runRate(totalRuns, legalBalls, ballsPerOver = 6) {
  if (legalBalls === 0) return '0.00'
  const overs = legalBalls / ballsPerOver
  return (totalRuns / overs).toFixed(2)
}

export function generateId() {
  return crypto.randomUUID()
}

export function formatDate(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

/**
 * Live scoring / post-result UI must read the same innings object that RECEIVED balls.
 * `status === 'completed'` drops `innings2`, so defaulting to `first` wrongly shows 1st-innings
 * ball history while totals are from the 2nd innings.
 */
export function resolveLiveMainInningsKey(match) {
  if (!match?.innings) return 'first'
  if (match.status === 'innings2') return 'second'
  if (match.status === 'completed') {
    const balls2 = match.innings.second?.balls
    if (Array.isArray(balls2) && balls2.length > 0) return 'second'
    return 'first'
  }
  return 'first'
}

export const DISMISSAL_TYPES = [
  { value: 'bowled', label: 'Bowled' },
  { value: 'caught', label: 'Caught' },
  { value: 'lbw', label: 'LBW' },
  { value: 'run_out', label: 'Run Out' },
  { value: 'stumped', label: 'Stumped' },
  { value: 'hit_wicket', label: 'Hit Wicket' },
  { value: 'retired', label: 'Retired' },
  { value: 'timed_out', label: 'Timed Out' },
  { value: 'obstructing', label: 'Obstructing the Field' },
]

export function dismissalLabel(type) {
  return DISMISSAL_TYPES.find(d => d.value === type)?.label ?? type
}

/**
 * @param {{ captainId?: string, players?: { id: string, name: string }[] } | null | undefined} team
 * @returns {{ id: string, name: string } | null}
 */
export function getCaptainForTeam(team) {
  if (!team?.captainId || !team.players?.length) return null
  return team.players.find((p) => p.id === team.captainId) ?? null
}

/** Append " (c)" when this player is the team's captain. */
export function formatPlayerNameWithCaptain(playerName, playerId, team) {
  if (!playerName || !playerId || !team?.captainId || team.captainId !== playerId) {
    return playerName ?? ''
  }
  return `${playerName} (c)`
}

/**
 * Tournament "final" match: `match.isFinal`. Prefer a completed final with a result for outcome.
 * @param {{ matches?: unknown[], teams?: { id: string, name: string }[] }} tournament
 * @returns {{ kind: 'winner', winnerName: string, winnerId?: string, description: string, match: object } | { kind: 'tie', description: string, match: object } | { kind: 'pending', match: object } | { kind: 'other', description: string, match: object } | null}
 */
export function getTournamentFinalOutcome(tournament) {
  const finals = (tournament.matches ?? []).filter((m) => m?.isFinal)
  if (!finals.length) return null
  const m = finals.find((x) => x.status === 'completed' && x.result) ?? finals[0]
  if (m.status !== 'completed' || !m.result) {
    return { kind: 'pending', match: m }
  }
  const r = m.result
  if (r.type === 'win' && r.winnerName) {
    return {
      kind: 'winner',
      winnerName: r.winnerName,
      winnerId: r.winnerId,
      description: r.description ?? '',
      match: m,
    }
  }
  if (r.type === 'tie') {
    return { kind: 'tie', description: r.description ?? 'Final tied', match: m }
  }
  return { kind: 'other', description: r.description ?? '', match: m }
}

/**
 * After n completed running runs (off the bat), which ends are striker / non-striker?
 * @param {boolean} hasPair — false if last-man (no non-striker)
 */
export function endsAfterRunningRuns(preStrikerId, preNonStrikerId, runs, hasPair) {
  if (!hasPair || !preNonStrikerId) {
    return { strikerAfter: preStrikerId, nonStrikerAfter: preNonStrikerId }
  }
  const n = Number(runs) || 0
  const odd = n % 2 === 1
  if (odd) {
    return { strikerAfter: preNonStrikerId, nonStrikerAfter: preStrikerId }
  }
  return { strikerAfter: preStrikerId, nonStrikerAfter: preNonStrikerId }
}

/**
 * Who faces next after a dismissal, given runs completed before the wicket on that ball.
 * @returns {{ strikerId: string, nonStrikerId: string }}
 */
export function strikerNonStrikerAfterDismissal(
  preStrikerId,
  preNonStrikerId,
  runsCompleted,
  dismissedPlayerId,
  incomingBatsmanId,
  hasNonStrikerPair,
) {
  const { strikerAfter, nonStrikerAfter } = endsAfterRunningRuns(
    preStrikerId,
    preNonStrikerId,
    runsCompleted,
    hasNonStrikerPair,
  )
  if (dismissedPlayerId === strikerAfter) {
    return { strikerId: incomingBatsmanId, nonStrikerId: nonStrikerAfter }
  }
  if (dismissedPlayerId === nonStrikerAfter) {
    return { strikerId: strikerAfter, nonStrikerId: incomingBatsmanId }
  }
  return { strikerId: incomingBatsmanId, nonStrikerId: strikerAfter }
}

/**
 * Credit batting runs on a run-out ball to striker vs non-striker (team total uses full `runs` on the ball).
 * Striker dismissed: all runs to striker. Non-striker dismissed: split (e.g. 2 runs → 1 each).
 */
/**
 * Rebuild batting order so crease batsmen lead the list; keeps other not‑at‑crease ids in relative order.
 * Used when manually correcting striker/non-striker during live scoring.
 */
export function rebuildBattingOrderAtCrease(prevOrder, strikerId, nonStrikerId) {
  const prev = prevOrder?.length ? [...prevOrder] : []
  const atCreased = new Set([strikerId].filter(Boolean))
  if (nonStrikerId) atCreased.add(nonStrikerId)
  const tail = prev.filter((id) => !atCreased.has(id))
  if (nonStrikerId) return [strikerId, nonStrikerId, ...tail]
  return [strikerId, ...tail]
}

export function splitRunOutRunsBetweenBatsmen(totalRuns, dismissedPlayerId, strikerId, nonStrikerId) {
  const r = Number(totalRuns) || 0
  if (r <= 0 || !dismissedPlayerId) return { strikerRuns: 0, nonStrikerRuns: 0 }
  if (dismissedPlayerId === strikerId) {
    return { strikerRuns: r, nonStrikerRuns: 0 }
  }
  if (nonStrikerId && dismissedPlayerId === nonStrikerId) {
    const nonStrikerRuns = Math.floor(r / 2)
    const strikerRuns = r - nonStrikerRuns
    return { strikerRuns, nonStrikerRuns }
  }
  return { strikerRuns: r, nonStrikerRuns: 0 }
}
