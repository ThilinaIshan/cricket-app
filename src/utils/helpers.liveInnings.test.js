import { describe, expect, it } from 'vitest'
import { resolveLiveMainInningsKey } from './helpers'

describe('resolveLiveMainInningsKey', () => {
  const base = (overrides = {}) => ({
    status: 'innings1',
    innings: { first: { balls: [] }, second: null },
    ...overrides,
  })

  it('innings2 → second', () => {
    expect(resolveLiveMainInningsKey(base({ status: 'innings2' }))).toBe('second')
  })

  it('completed with 2nd innings balls → second', () => {
    expect(
      resolveLiveMainInningsKey(
        base({
          status: 'completed',
          innings: {
            first: { balls: [{ id: 'a' }] },
            second: { balls: [{ id: 'b' }] },
          },
        }),
      ),
    ).toBe('second')
  })

  it('completed with empty 2nd → first', () => {
    expect(
      resolveLiveMainInningsKey(
        base({
          status: 'completed',
          innings: {
            first: { balls: [{ id: 'a' }] },
            second: { balls: [] },
          },
        }),
      ),
    ).toBe('first')
  })

  it('innings1 → first', () => {
    expect(resolveLiveMainInningsKey(base())).toBe('first')
  })
})
