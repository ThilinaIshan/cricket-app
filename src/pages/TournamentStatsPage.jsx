import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCricketState } from '../context/CricketContext'
import { computeTournamentLeaderboards, computeTournamentCatchesLeaderboard } from '../utils/scorecardCalculators'
import { formatPlayerNameWithCaptain } from '../utils/helpers'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'

function StatCard({ label, value, sub, playerId, tournamentId }) {
  const inner = (
    <Card className="text-center hover:shadow-md transition-shadow">
      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      {sub && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{sub}</p>}
    </Card>
  )
  if (playerId && tournamentId) {
    return <Link to={`/tournaments/${tournamentId}/players/${playerId}`}>{inner}</Link>
  }
  return inner
}

function BattingLeaderboard({ rows, tournamentId, teams }) {
  if (!rows.length) return <p className="text-sm text-gray-400 py-8 text-center">No batting data yet.</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <th className="px-3 py-2.5 text-left text-gray-500 font-semibold">#</th>
            <th className="px-3 py-2.5 text-left text-gray-500 font-semibold">Player</th>
            <th className="px-3 py-2.5 text-left text-gray-500 font-semibold">Team</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Inn</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Runs</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">HS</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Avg</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">SR</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">4s</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">6s</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Dots</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const tm = teams?.find((t) => t.id === r.teamId)
            return (
            <tr key={r.playerId} className={`border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-800/50 ${i === 0 ? 'bg-primary-50/40 dark:bg-primary-900/10' : ''}`}>
              <td className="px-3 py-2.5 text-gray-400">{i + 1}</td>
              <td className="px-3 py-2.5">
                <Link
                  to={`/tournaments/${tournamentId}/players/${r.playerId}`}
                  className="font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                >
                  {formatPlayerNameWithCaptain(r.playerName, r.playerId, tm)}
                </Link>
              </td>
              <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400">{r.teamName}</td>
              <td className="px-2 py-2.5 text-center text-gray-600 dark:text-gray-300">{r.innings}</td>
              <td className="px-2 py-2.5 text-center font-bold text-gray-900 dark:text-white">{r.runs}</td>
              <td className="px-2 py-2.5 text-center text-gray-600 dark:text-gray-300">{r.highScore}</td>
              <td className="px-2 py-2.5 text-center text-gray-500">{r.average}</td>
              <td className="px-2 py-2.5 text-center text-gray-500">{r.strikeRate}</td>
              <td className="px-2 py-2.5 text-center text-primary-600 dark:text-primary-400 font-medium">{r.fours}</td>
              <td className="px-2 py-2.5 text-center text-primary-700 dark:text-primary-300 font-semibold">{r.sixes}</td>
              <td className="px-2 py-2.5 text-center text-gray-400">{r.dots}</td>
            </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function BowlingLeaderboard({ rows, tournamentId, teams }) {
  if (!rows.length) return <p className="text-sm text-gray-400 py-8 text-center">No bowling data yet.</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <th className="px-3 py-2.5 text-left text-gray-500 font-semibold">#</th>
            <th className="px-3 py-2.5 text-left text-gray-500 font-semibold">Player</th>
            <th className="px-3 py-2.5 text-left text-gray-500 font-semibold">Team</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Inn</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">O</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">W</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">R</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Econ</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Avg</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Best</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">M</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Wd</th>
            <th className="px-2 py-2.5 text-center text-gray-500 font-semibold">Nb</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const tm = teams?.find((t) => t.id === r.teamId)
            return (
            <tr key={r.playerId} className={`border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-800/50 ${i === 0 ? 'bg-danger-50/40 dark:bg-danger-900/10' : ''}`}>
              <td className="px-3 py-2.5 text-gray-400">{i + 1}</td>
              <td className="px-3 py-2.5">
                <Link
                  to={`/tournaments/${tournamentId}/players/${r.playerId}`}
                  className="font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                >
                  {formatPlayerNameWithCaptain(r.playerName, r.playerId, tm)}
                </Link>
              </td>
              <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400">{r.teamName}</td>
              <td className="px-2 py-2.5 text-center text-gray-600 dark:text-gray-300">{r.innings}</td>
              <td className="px-2 py-2.5 text-center text-gray-600 dark:text-gray-300">{r.overs}</td>
              <td className="px-2 py-2.5 text-center font-bold text-danger-600 dark:text-danger-400">{r.wickets}</td>
              <td className="px-2 py-2.5 text-center font-bold text-gray-900 dark:text-white">{r.runsConceded}</td>
              <td className="px-2 py-2.5 text-center text-gray-500">{r.economy}</td>
              <td className="px-2 py-2.5 text-center text-gray-500">{r.average}</td>
              <td className="px-2 py-2.5 text-center text-accent-600 dark:text-accent-400 font-medium">{r.bestFigures}</td>
              <td className="px-2 py-2.5 text-center text-gray-400">{r.maidens}</td>
              <td className="px-2 py-2.5 text-center text-warning-600 dark:text-warning-400">{r.wides}</td>
              <td className="px-2 py-2.5 text-center text-warning-600 dark:text-warning-400">{r.noBalls}</td>
            </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function CatchesLeaderboard({ rows, tournamentId, teams }) {
  if (!rows.length) {
    return <p className="text-sm text-gray-400 py-8 text-center">No caught dismissals recorded yet.</p>
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <th className="px-3 py-2.5 text-left text-gray-500 font-semibold">#</th>
            <th className="px-3 py-2.5 text-left text-gray-500 font-semibold">Player</th>
            <th className="px-3 py-2.5 text-left text-gray-500 font-semibold">Team</th>
            <th className="px-3 py-2.5 text-center text-gray-500 font-semibold">Ct</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const tm = teams?.find((t) => t.id === r.teamId)
            return (
            <tr
              key={r.playerId}
              className={`border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-800/50 ${i === 0 ? 'bg-accent-50/40 dark:bg-accent-900/10' : ''}`}
            >
              <td className="px-3 py-2.5 text-gray-400">{i + 1}</td>
              <td className="px-3 py-2.5">
                <Link
                  to={`/tournaments/${tournamentId}/players/${r.playerId}`}
                  className="font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                >
                  {formatPlayerNameWithCaptain(r.playerName, r.playerId, tm)}
                </Link>
              </td>
              <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400">{r.teamName}</td>
              <td className="px-3 py-2.5 text-center font-bold text-accent-600 dark:text-accent-400">{r.catches}</td>
            </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const TABS = ['Batting', 'Bowling', 'Fielding']

export default function TournamentStatsPage() {
  const { tournamentId } = useParams()
  const state = useCricketState()
  const [activeTab, setActiveTab] = useState(0)
  const [pdfBusy, setPdfBusy] = useState(false)

  const tournament = state?.tournaments?.find(t => t.id === tournamentId)
  if (!tournament) return (
    <div className="text-center py-20">
      <p className="text-gray-400">Tournament not found.</p>
    </div>
  )

  const { batting, bowling } = computeTournamentLeaderboards(tournament)
  const catches = computeTournamentCatchesLeaderboard(tournament)

  const topRuns = batting[0]
  const topWickets = bowling[0]
  const topSixes = [...batting].sort((a, b) => b.sixes - a.sixes)[0]
  const topFours = [...batting].sort((a, b) => b.fours - a.fours)[0]
  const topCatches = catches[0]
  const teamById = Object.fromEntries((tournament.teams ?? []).map((t) => [t.id, t]))

  return (
    <div className="space-y-6">
      {/* Sticky below fixed navbar */}
      <div className="sticky top-14 z-40 -mx-3 sm:-mx-6 px-3 sm:px-6 py-3 mb-2 space-y-1 bg-gray-50/95 dark:bg-gray-950/95 backdrop-blur-md border-b border-gray-200/70 dark:border-gray-700/70 shadow-sm">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-gray-400">
          <Link to="/" className="hover:text-gray-600 dark:hover:text-gray-300 shrink-0">Home</Link>
          <span>/</span>
          <Link to={`/tournaments/${tournamentId}`} className="hover:text-gray-600 dark:hover:text-gray-300 truncate max-w-[160px] sm:max-w-none">{tournament.name}</Link>
          <span>/</span>
          <span className="text-gray-700 dark:text-gray-300 font-medium shrink-0">Stats</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">{tournament.name} — Stats</h1>
          <Button
            size="sm"
            variant="secondary"
            disabled={pdfBusy}
            onClick={async () => {
              setPdfBusy(true)
              try {
                const { generateTournamentStatsPdf } = await import('../utils/tournamentPdfReport')
                await generateTournamentStatsPdf(tournament)
              } catch (e) {
                console.error(e)
                window.alert('Could not generate PDF. Try again or check the browser console.')
              } finally {
                setPdfBusy(false)
              }
            }}
          >
            {pdfBusy ? 'Building PDF…' : 'Download PDF report'}
          </Button>
        </div>
      </div>

      {/* Quick stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          label="Most Runs"
          value={topRuns ? topRuns.runs : '—'}
          sub={topRuns ? formatPlayerNameWithCaptain(topRuns.playerName, topRuns.playerId, teamById[topRuns.teamId]) : ''}
          playerId={topRuns?.playerId}
          tournamentId={tournamentId}
        />
        <StatCard
          label="Most Wickets"
          value={topWickets ? topWickets.wickets : '—'}
          sub={topWickets ? formatPlayerNameWithCaptain(topWickets.playerName, topWickets.playerId, teamById[topWickets.teamId]) : ''}
          playerId={topWickets?.playerId}
          tournamentId={tournamentId}
        />
        <StatCard
          label="Most Catches"
          value={topCatches ? topCatches.catches : '—'}
          sub={topCatches ? formatPlayerNameWithCaptain(topCatches.playerName, topCatches.playerId, teamById[topCatches.teamId]) : ''}
          playerId={topCatches?.playerId}
          tournamentId={tournamentId}
        />
        <StatCard
          label="Most Sixes"
          value={topSixes?.sixes ?? '—'}
          sub={topSixes ? formatPlayerNameWithCaptain(topSixes.playerName, topSixes.playerId, teamById[topSixes.teamId]) : ''}
          playerId={topSixes?.playerId}
          tournamentId={tournamentId}
        />
        <StatCard
          label="Most Fours"
          value={topFours?.fours ?? '—'}
          sub={topFours ? formatPlayerNameWithCaptain(topFours.playerName, topFours.playerId, teamById[topFours.teamId]) : ''}
          playerId={topFours?.playerId}
          tournamentId={tournamentId}
        />
      </div>

      {/* Tabs */}
      <div>
        <div className="flex gap-1 mb-4 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
          {TABS.map((tab, i) => (
            <button
              key={tab}
              onClick={() => setActiveTab(i)}
              className={`px-5 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === i
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 0 && (
          <BattingLeaderboard rows={batting} tournamentId={tournamentId} teams={tournament.teams} />
        )}
        {activeTab === 1 && (
          <BowlingLeaderboard rows={bowling} tournamentId={tournamentId} teams={tournament.teams} />
        )}
        {activeTab === 2 && (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Counts only dismissals recorded as <span className="font-medium text-gray-700 dark:text-gray-300">Caught</span>, with a fielder selected.
            </p>
            <CatchesLeaderboard rows={catches} tournamentId={tournamentId} teams={tournament.teams} />
          </div>
        )}
      </div>
    </div>
  )
}
