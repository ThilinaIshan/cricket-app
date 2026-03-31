import { describe, expect, it } from 'vitest'
import { tournamentDetailPath, wizardCanAdvanceFromStep } from './wizardStepGuards'

describe('wizard flow §3.2', () => {
  it('step 0 blocked when name empty', () => {
    expect(wizardCanAdvanceFromStep(0, { tournamentName: '  ', teamsCount: 0 })).toBe(false)
    expect(wizardCanAdvanceFromStep(0, { tournamentName: 'T1', teamsCount: 0 })).toBe(true)
  })

  it('step 1 requires two teams', () => {
    expect(wizardCanAdvanceFromStep(1, { tournamentName: 'T', teamsCount: 1 })).toBe(false)
    expect(wizardCanAdvanceFromStep(1, { tournamentName: 'T', teamsCount: 2 })).toBe(true)
  })

  it('steps 2–3 always allowed', () => {
    expect(wizardCanAdvanceFromStep(2, { tournamentName: '', teamsCount: 0 })).toBe(true)
    expect(wizardCanAdvanceFromStep(3, { tournamentName: '', teamsCount: 0 })).toBe(true)
  })

  it('tournament detail path', () => {
    expect(tournamentDetailPath('abc-123')).toBe('/tournaments/abc-123')
  })
})
