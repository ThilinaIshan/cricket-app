import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useRef,
  useState,
} from 'react'
import { cricketReducer, ACTIONS } from './cricketReducer'
import { initialState } from './initialState'
import TransactionLoadingOverlay from '../components/ui/TransactionLoadingOverlay'
import { fetchCricketAppState, saveCricketAppState } from '../services/cricketStateService'

const CricketStateContext = createContext(null)
const CricketDispatchContext = createContext(null)
const CricketTransactionPendingContext = createContext(false)
/** @type {import('react').Context<((tournaments: unknown[]) => Promise<void>)|null>} */
const CricketSaveNowContext = createContext(null)

/** Ball-by-ball scoring stays responsive — no blocking overlay (data still saves). */
const DISPATCH_WITHOUT_GLOBAL_OVERLAY = new Set([
  ACTIONS.ADD_BALL,
  ACTIONS.UNDO_LAST_BALL,
  ACTIONS.SET_CURRENT_PLAYERS,
  ACTIONS.ADD_SUPER_OVER_BALL,
  ACTIONS.UNDO_SUPER_OVER_BALL,
  ACTIONS.SET_SUPER_OVER_PLAYERS,
  ACTIONS.BEGIN_SUPER_OVER,
  ACTIONS.START_SUPER_OVER_INNINGS,
  ACTIONS.END_SUPER_OVER_INNINGS,
  ACTIONS.LOAD_STATE,
])

/**
 * Delay before auto-save after state changes. Use 0 so each live-scoring tap (runs, Wd, W, etc.)
 * schedules a write right away; faster taps replace the in-flight request with a newer full snapshot.
 */
const PERSIST_DEBOUNCE_MS = 0

export function CricketProvider({ children }) {
  const [state, baseDispatch] = useReducer(cricketReducer, initialState)
  const [hydrated, setHydrated] = useState(false)
  /** Saves only when true: set after a successful initial load, or once the user has local tournament data (GET failed / offline). */
  const [persistEnabled, setPersistEnabled] = useState(false)

  const depthRef = useRef(0)
  const [isTransactionPending, setIsTransactionPending] = useState(false)

  const scheduleTransactionEnd = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        depthRef.current = Math.max(0, depthRef.current - 1)
        setIsTransactionPending(depthRef.current > 0)
      })
    })
  }, [])

  const dispatch = useCallback(
    (action) => {
      if (DISPATCH_WITHOUT_GLOBAL_OVERLAY.has(action.type)) {
        baseDispatch(action)
        return
      }
      depthRef.current += 1
      setIsTransactionPending(true)
      try {
        baseDispatch(action)
      } finally {
        scheduleTransactionEnd()
      }
    },
    [baseDispatch, scheduleTransactionEnd],
  )

  /** Writes the full tournaments array immediately (same Mongo document as debounced saves). */
  const saveTournamentsNow = useCallback(async (tournaments) => {
    await saveCricketAppState(tournaments)
    setPersistEnabled(true)
  }, [])

  useEffect(() => {
    const ac = new AbortController()
    ;(async () => {
      try {
        const data = await fetchCricketAppState(ac.signal)
        if (ac.signal.aborted) return
        baseDispatch({ type: ACTIONS.LOAD_STATE, payload: data })
        setPersistEnabled(true)
      } catch (err) {
        if (err?.name === 'AbortError') return
        /* Empty state; persist stays off until the user adds tournaments (see effect below). */
      } finally {
        if (!ac.signal.aborted) setHydrated(true)
      }
    })()
    return () => ac.abort()
  }, [baseDispatch])

  /** If the API was unreachable on load, still allow saves once there is something worth sending (avoids PUT while still empty). */
  useEffect(() => {
    if (!hydrated || persistEnabled) return
    if (state.tournaments.length > 0) setPersistEnabled(true)
  }, [hydrated, persistEnabled, state.tournaments.length])

  useEffect(() => {
    if (!hydrated || !persistEnabled) return
    const ac = new AbortController()
    const timer = setTimeout(() => {
      saveCricketAppState(state.tournaments, ac.signal).catch((err) => {
        if (import.meta.env.DEV && err?.name !== 'AbortError') {
          console.warn('[CricketProvider] Failed to save state to API:', err)
        }
      })
    }, PERSIST_DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      ac.abort()
    }
  }, [state, hydrated, persistEnabled])

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-gray-50 dark:bg-gray-950 text-gray-600 dark:text-gray-400">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" aria-hidden />
        <p className="text-sm">Loading saved data…</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 max-w-xs text-center px-4">
          Start the Express API (<code className="px-1 rounded bg-gray-200 dark:bg-gray-800">cricket-api</code>) and ensure
           <code className="px-1 rounded bg-gray-200 dark:bg-gray-800">API_PROXY_TARGET</code> in <code className="px-1 rounded bg-gray-200 dark:bg-gray-800">.env</code> matches it, or set <code className="px-1 rounded bg-gray-200 dark:bg-gray-800">VITE_API_BASE</code> for production.
        </p>
      </div>
    )
  }

  return (
    <CricketStateContext.Provider value={state}>
      <CricketTransactionPendingContext.Provider value={isTransactionPending}>
        <CricketDispatchContext.Provider value={dispatch}>
          <CricketSaveNowContext.Provider value={saveTournamentsNow}>
            {isTransactionPending && <TransactionLoadingOverlay />}
            {children}
          </CricketSaveNowContext.Provider>
        </CricketDispatchContext.Provider>
      </CricketTransactionPendingContext.Provider>
    </CricketStateContext.Provider>
  )
}

export function useCricketState() {
  const ctx = useContext(CricketStateContext)
  if (!ctx && ctx !== null) throw new Error('useCricketState must be inside CricketProvider')
  return ctx
}

export function useCricketDispatch() {
  const ctx = useContext(CricketDispatchContext)
  if (!ctx && ctx !== null) throw new Error('useCricketDispatch must be inside CricketProvider')
  return ctx
}

/** True while a cricket data transaction (reducer dispatch) is being finalized in the UI */
export function useCricketTransactionPending() {
  return useContext(CricketTransactionPendingContext)
}

/** Persist the given tournaments array to the API now (enables ongoing debounced saves). */
export function useSaveTournamentsNow() {
  const fn = useContext(CricketSaveNowContext)
  if (fn == null) throw new Error('useSaveTournamentsNow must be used inside CricketProvider after hydrate')
  return fn
}

export { ACTIONS }
