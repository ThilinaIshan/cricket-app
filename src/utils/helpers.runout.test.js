import { describe, expect, it } from 'vitest'
import { splitRunOutRunsBetweenBatsmen } from './helpers'

describe('run-out split §3.6', () => {
  const s = 'st1'
  const ns = 'ns1'

  it('striker dismissed gets all runs', () => {
    expect(splitRunOutRunsBetweenBatsmen(3, s, s, ns)).toEqual({ strikerRuns: 3, nonStrikerRuns: 0 })
  })

  it('non-striker dismissed splits', () => {
    expect(splitRunOutRunsBetweenBatsmen(2, ns, s, ns)).toEqual({ strikerRuns: 1, nonStrikerRuns: 1 })
    expect(splitRunOutRunsBetweenBatsmen(3, ns, s, ns)).toEqual({ strikerRuns: 2, nonStrikerRuns: 1 })
  })
})
