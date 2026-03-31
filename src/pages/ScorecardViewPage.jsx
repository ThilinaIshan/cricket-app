import { Link, useParams } from 'react-router-dom'
import { useCricketState } from '../context/CricketContext'
import { computeBattingCard, computeBowlingCard, computeInningsSummary } from '../utils/scorecardCalculators'
import { dismissalLabel, formatPlayerNameWithCaptain } from '../utils/helpers'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'

function BattingCard({ balls, battingPlayers, battingTeam, title }) {
  const rows = computeBattingCard(balls, battingPlayers)
  const summary = computeInningsSummary(balls)

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-4 py-2.5 bg-primary-50 dark:bg-primary-900/30 border-b border-primary-100 dark:border-primary-800">
        <h3 className="text-sm font-semibold text-primary-800 dark:text-primary-200">BAT {title}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-700">
              <th className="px-3 py-2 text-left text-gray-500 dark:text-gray-400 font-medium">Batsman</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">R</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">B</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">0s</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">1s</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">2s</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">3s</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">4s</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">6s</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">SR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.playerId} className={`border-b border-gray-50 dark:border-gray-700/50 ${!r.isOut ? 'bg-accent-50/30 dark:bg-accent-900/10' : ''}`}>
                <td className="px-3 py-2">
                  <div className="font-medium text-gray-800 dark:text-gray-200">
                    {formatPlayerNameWithCaptain(r.playerName, r.playerId, battingTeam)}
                  </div>
                  <div className="text-gray-400 text-xs">{r.isOut ? dismissalLabel(r.dismissalType) + (r.fielderName ? ` (${r.fielderName})` : '') : 'not out'}</div>
                </td>
                <td className="px-2 py-2 text-center font-bold text-gray-900 dark:text-white">{r.runs}</td>
                <td className="px-2 py-2 text-center text-gray-600 dark:text-gray-300">{r.balls}</td>
                <td className="px-2 py-2 text-center text-gray-500">{r.dots}</td>
                <td className="px-2 py-2 text-center text-gray-500">{r.singles}</td>
                <td className="px-2 py-2 text-center text-gray-500">{r.twos}</td>
                <td className="px-2 py-2 text-center text-gray-500">{r.threes}</td>
                <td className="px-2 py-2 text-center text-primary-600 dark:text-primary-400 font-medium">{r.fours}</td>
                <td className="px-2 py-2 text-center text-primary-700 dark:text-primary-300 font-semibold">{r.sixes}</td>
                <td className="px-2 py-2 text-center text-gray-500">{r.strikeRate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-3 py-2 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-100 dark:border-gray-700 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
        <span className="font-semibold text-gray-800 dark:text-gray-200">{summary.totalRuns}/{summary.wickets}</span>
        <span>({summary.oversString} ov)</span>
        <span>RR: {summary.runRate}</span>
        <span>Extras: {summary.extras.total} (Wd {summary.extras.wides}, Nb {summary.extras.noBalls}, LB {summary.extras.legByes}, B {summary.extras.byes})</span>
      </div>
    </div>
  )
}

function BowlingCard({ balls, bowlingPlayers, bowlingTeam, ballsPerOver, title }) {
  const rows = computeBowlingCard(balls, bowlingPlayers, ballsPerOver)

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-100 dark:border-amber-800">
        <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-200">BOWL {title}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-700">
              <th className="px-3 py-2 text-left text-gray-500 dark:text-gray-400 font-medium">Bowler</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">O</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">M</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">R</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">W</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">4s</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">6s</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">Wd</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">Nb</th>
              <th className="px-2 py-2 text-center text-gray-500 font-medium">Econ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.playerId} className="border-b border-gray-50 dark:border-gray-700/50">
                <td className="px-3 py-2 font-medium text-gray-800 dark:text-gray-200">
                  {formatPlayerNameWithCaptain(r.playerName, r.playerId, bowlingTeam)}
                </td>
                <td className="px-2 py-2 text-center text-gray-600 dark:text-gray-300">{r.overs}</td>
                <td className="px-2 py-2 text-center text-gray-500">{r.maidens}</td>
                <td className="px-2 py-2 text-center font-bold text-gray-900 dark:text-white">{r.runsConceded}</td>
                <td className="px-2 py-2 text-center font-bold text-danger-600 dark:text-danger-400">{r.wickets}</td>
                <td className="px-2 py-2 text-center text-primary-600 dark:text-primary-400">{r.fours}</td>
                <td className="px-2 py-2 text-center text-primary-700 dark:text-primary-300">{r.sixes}</td>
                <td className="px-2 py-2 text-center text-warning-600 dark:text-warning-400">{r.wides}</td>
                <td className="px-2 py-2 text-center text-warning-600 dark:text-warning-400">{r.noBalls}</td>
                <td className="px-2 py-2 text-center text-gray-500">{r.economy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function ScorecardViewPage() {
  const { tournamentId, matchId } = useParams()
  const state = useCricketState()

  const tournament = state?.tournaments?.find(t => t.id === tournamentId)
  const match = tournament?.matches?.find(m => m.id === matchId)

  if (!match) return (
    <div className="text-center py-20">
      <p className="text-gray-500 dark:text-gray-400">Match not found.</p>
    </div>
  )

  const getTeam = (id) => tournament.teams.find(t => t.id === id)
  const teamA = getTeam(match.teamAId)
  const teamB = getTeam(match.teamBId)

  const inningsList = [
    { key: 'first', label: '1st Innings', inn: match.innings.first },
    { key: 'second', label: '2nd Innings', inn: match.innings.second },
    { key: 'so-first', label: 'Super over (1/2)', inn: match.superOver?.innings?.first },
    { key: 'so-second', label: 'Super over (2/2)', inn: match.superOver?.innings?.second },
  ].filter(({ inn }) => inn && inn.balls.length > 0)

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-1 text-sm text-gray-400">
            <Link to="/" className="hover:text-gray-600 dark:hover:text-gray-300">Home</Link>
            <span>/</span>
            <Link to={`/tournaments/${tournamentId}`} className="hover:text-gray-600 dark:hover:text-gray-300 truncate max-w-[100px] sm:max-w-none">{tournament.name}</Link>
            <span>/</span>
            <span className="text-gray-700 dark:text-gray-300 truncate max-w-[100px] sm:max-w-none">{match.name}</span>
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
            {teamA?.name} <span className="text-gray-400">vs</span> {teamB?.name}
          </h1>
          <Badge status={match.status} className="mt-1" />
          {match.result && (
            <p className="mt-2 text-sm font-semibold text-accent-600 dark:text-accent-400">
              {match.result.description}
            </p>
          )}
        </div>
        {(match.status === 'innings1' || match.status === 'innings2' || match.status === 'so_innings1' || match.status === 'so_innings2') && (
          <Link to={`/tournaments/${tournamentId}/matches/${matchId}/score`} className="shrink-0">
            <Button size="sm" variant="danger">Live Scoring</Button>
          </Link>
        )}
      </div>

      {inningsList.length === 0 && (
        <div className="text-center py-10 text-gray-400">No balls recorded yet.</div>
      )}

      {inningsList.map(({ key, label, inn }) => {
        const battingTeam = getTeam(inn.battingTeamId)
        const bowlingTeam = getTeam(inn.bowlingTeamId)
        return (
          <div key={key} className="space-y-3">
            <h2 className="text-base font-semibold text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700 pb-2">
              {label}: {battingTeam?.name} batting
            </h2>
            <div className="grid lg:grid-cols-2 gap-4">
              <BattingCard
                balls={inn.balls}
                battingPlayers={battingTeam?.players ?? []}
                battingTeam={battingTeam}
                title={battingTeam?.name}
              />
              <BowlingCard
                balls={inn.balls}
                bowlingPlayers={bowlingTeam?.players ?? []}
                bowlingTeam={bowlingTeam}
                ballsPerOver={match.ballsPerOver}
                title={bowlingTeam?.name}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
