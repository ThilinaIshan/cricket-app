import { describe, expect, it } from 'vitest'
import { buildTournamentSpotlightTableRows } from './tournamentPdfReport'
import { SITE_BRANDING } from '../config/siteBranding'

describe('PDF spotlight §3.9', () => {
  const tournament = {
    teams: [{ id: '1' }, { id: '2' }],
    matches: [{ status: 'completed', result: {} }, { status: 'scheduled' }],
  }
  const batting = [{ runs: 47, playerName: 'gn', teamName: 'vdvb' }]
  const bowling = [{ wickets: 1, playerName: 'btnyn', teamName: 'vdv' }]
  const catches = []

  it('last row is Completed, no provider / IT solution row', () => {
    const rows = buildTournamentSpotlightTableRows(tournament, batting, bowling, catches)
    expect(rows.length).toBe(8)
    const last = rows[rows.length - 1]
    expect(last[0]).toBe('Completed')
    expect(last[1]).toBe('1')
    const flat = rows.flat().join(' ')
    expect(flat).not.toMatch(/IT solution provider/i)
    expect(flat).not.toContain(SITE_BRANDING.providerName)
  })
})
