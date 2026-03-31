import { apiRequest } from './apiClient'

/** @typedef {{ tournaments: unknown[] }} AppStateDto */

/**
 * Fetch persisted app state from the backend (Mongo via cricket-api).
 * Always returns `{ tournaments }` so the UI can always replace local state from the server.
 * @param {AbortSignal} [signal]
 * @returns {Promise<AppStateDto>}
 */
export async function fetchCricketAppState(signal) {
  const raw = await apiRequest('/api/state', { signal })
  const tournaments = Array.isArray(raw?.tournaments) ? raw.tournaments : []
  return { tournaments }
}

/**
 * Persist tournaments snapshot (matches cricket-api PUT /api/state contract).
 * @param {unknown[]} tournaments
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ ok?: boolean }|undefined>}
 */
export function saveCricketAppState(tournaments, signal) {
  return apiRequest('/api/state', {
    method: 'PUT',
    json: { tournaments },
    signal,
  })
}
