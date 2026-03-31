/**
 * Pure guards for tournament wizard step advancement (used by UI + tests).
 */
export function wizardCanAdvanceFromStep(stepIndex, { tournamentName = '', teamsCount = 0 } = {}) {
  if (stepIndex === 0) return tournamentName.trim().length > 0
  if (stepIndex === 1) return teamsCount >= 2
  return true
}

/** Expected route after successful create */
export function tournamentDetailPath(tournamentId) {
  return `/tournaments/${tournamentId}`
}
