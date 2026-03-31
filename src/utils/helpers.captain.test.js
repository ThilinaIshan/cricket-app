import { describe, expect, it } from 'vitest'
import { formatPlayerNameWithCaptain, getCaptainForTeam } from './helpers'

describe('captain helpers', () => {
  const team = {
    id: 't1',
    captainId: 'p1',
    players: [
      { id: 'p1', name: 'Alice' },
      { id: 'p2', name: 'Bob' },
    ],
  }

  it('getCaptainForTeam', () => {
    expect(getCaptainForTeam(team)).toEqual({ id: 'p1', name: 'Alice' })
    expect(getCaptainForTeam({ ...team, captainId: 'missing' })).toBeNull()
    expect(getCaptainForTeam(null)).toBeNull()
  })

  it('formatPlayerNameWithCaptain', () => {
    expect(formatPlayerNameWithCaptain('Alice', 'p1', team)).toBe('Alice (c)')
    expect(formatPlayerNameWithCaptain('Bob', 'p2', team)).toBe('Bob')
  })
})
