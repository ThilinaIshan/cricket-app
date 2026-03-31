import { Link, useParams } from 'react-router-dom'
import { useCricketState } from '../context/CricketContext'
import {
  computeTournamentPointsTable,
  POINTS_WIN,
  POINTS_TIE_EACH,
} from '../utils/pointsTable'
import { getCaptainForTeam } from '../utils/helpers'

export default function PointsTablePage() {
  const { tournamentId } = useParams()
  const state = useCricketState()
  const tournament = state?.tournaments?.find((t) => t.id === tournamentId)

  if (!tournament) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-400">Tournament not found.</p>
        <Link to="/" className="text-primary-600 dark:text-primary-400 text-sm mt-2 inline-block">
          Home
        </Link>
      </div>
    )
  }

  const rows = computeTournamentPointsTable(tournament)
  const hasCompleted = tournament.matches.some((m) => m.status === 'completed' && m.result)

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="sticky top-14 z-40 -mx-3 sm:mx-0 px-3 sm:px-0 py-3 space-y-2 bg-gray-50/95 dark:bg-gray-950/95 backdrop-blur-md border-b border-gray-200/70 dark:border-gray-700/70">
        <nav className="flex flex-wrap items-center gap-x-2 text-sm text-gray-400">
          <Link to="/" className="hover:text-gray-600 dark:hover:text-gray-300">
            Home
          </Link>
          <span>/</span>
          <Link
            to={`/tournaments/${tournamentId}`}
            className="hover:text-gray-600 dark:hover:text-gray-300 truncate max-w-[200px]"
          >
            {tournament.name}
          </Link>
          <span>/</span>
          <span className="text-gray-700 dark:text-gray-300 font-medium">Points table</span>
        </nav>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
          Points table
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{tournament.name}</p>
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden shadow-sm">
        {!hasCompleted && rows.length > 0 && (
          <p className="text-xs text-gray-500 dark:text-gray-400 px-4 py-3 border-b border-gray-100 dark:border-gray-700/80 bg-gray-50/80 dark:bg-gray-900/40">
            Points and NRR update when you finish matches with a result. All teams start at zero.
          </p>
        )}
        {rows.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 p-6 text-center">
            No teams in this tournament yet. Add teams on the tournament page to see the table.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-500">#</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-500">Team</th>
                  <th className="px-2 py-2.5 text-left font-semibold text-gray-500">Capt</th>
                  <th className="px-2 py-2.5 text-center font-semibold text-gray-500">P</th>
                  <th className="px-2 py-2.5 text-center font-semibold text-gray-500">W</th>
                  <th className="px-2 py-2.5 text-center font-semibold text-gray-500">L</th>
                  <th className="px-2 py-2.5 text-center font-semibold text-gray-500">T</th>
                  <th className="px-2 py-2.5 text-center font-semibold text-gray-500">Pts</th>
                  <th className="px-2 py-2.5 text-center font-semibold text-gray-500">NRR</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const tm = tournament.teams.find((t) => t.id === r.teamId)
                  const cap = getCaptainForTeam(tm)
                  return (
                  <tr
                    key={r.teamId}
                    className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30"
                  >
                    <td className="px-3 py-2.5 text-gray-400">{i + 1}</td>
                    <td className="px-3 py-2.5">
                      <Link
                        to={`/tournaments/${tournamentId}/teams/${r.teamId}`}
                        className="font-medium text-primary-600 dark:text-primary-400 hover:underline"
                      >
                        {r.teamName}
                      </Link>
                    </td>
                    <td className="px-2 py-2.5 text-xs text-gray-500 dark:text-gray-400 truncate max-w-[7rem] sm:max-w-none">
                      {cap ? cap.name : '—'}
                    </td>
                    <td className="px-2 py-2.5 text-center text-gray-700 dark:text-gray-300">
                      {r.played}
                    </td>
                    <td className="px-2 py-2.5 text-center text-accent-600 dark:text-accent-400 font-medium">
                      {r.won}
                    </td>
                    <td className="px-2 py-2.5 text-center text-gray-600 dark:text-gray-400">
                      {r.lost}
                    </td>
                    <td className="px-2 py-2.5 text-center text-gray-600 dark:text-gray-400">
                      {r.tied}
                    </td>
                    <td className="px-2 py-2.5 text-center font-bold text-gray-900 dark:text-white">
                      {r.points}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono text-xs tabular-nums text-gray-800 dark:text-gray-200">
                      {r.played === 0 ? '—' : r.nrrDisplay}
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 p-4 text-sm text-gray-600 dark:text-gray-400 space-y-2">
        <p className="font-semibold text-gray-800 dark:text-gray-200">How this table works</p>
        <ul className="list-disc list-inside space-y-1">
          <li>
            <strong>Points:</strong> {POINTS_WIN} for a win, {POINTS_TIE_EACH} for each team in a
            tie, 0 for a loss. Only <strong>completed</strong> matches with a result are counted.
          </li>
          <li>
            <strong>NRR (Net Run Rate):</strong>{' '}
            <code className="text-xs bg-gray-200 dark:bg-gray-800 px-1 rounded">
              (runs scored ÷ overs faced) − (runs conceded ÷ overs bowled)
            </code>{' '}
            across those matches. Overs are from <strong>legal balls</strong> only
            (wides/no-balls excluded from over length). Higher NRR ranks above when points are equal.
          </li>
        </ul>
      </div>

      <div className="flex gap-3">
        <Link to={`/tournaments/${tournamentId}`}>
          <span className="text-sm text-primary-600 dark:text-primary-400 hover:underline">
            ← Back to tournament
          </span>
        </Link>
      </div>
    </div>
  )
}
