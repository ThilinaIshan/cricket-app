import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { useCricketState, useCricketDispatch, useSaveTournamentsNow, ACTIONS } from '../context/CricketContext'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import Input from '../components/ui/Input'
import EmptyState from '../components/ui/EmptyState'
import {
  formatDate,
  generateId,
  getCaptainForTeam,
  formatPlayerNameWithCaptain,
  getTournamentFinalOutcome,
} from '../utils/helpers'
import { computeInningsSummary, computeTournamentLeaderboards } from '../utils/scorecardCalculators'

function LeaderPill({ label, value, sub, playerId, tournamentId }) {
  const card = (
    <Card className="text-center hover:shadow-md hover:border-primary-300 dark:hover:border-primary-700 transition-all h-full">
      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      {sub ? (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate" title={sub}>{sub}</p>
      ) : (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">—</p>
      )}
    </Card>
  )
  if (playerId) {
    return (
      <Link to={`/tournaments/${tournamentId}/players/${playerId}`} className="block min-w-0">
        {card}
      </Link>
    )
  }
  return card
}

export default function TournamentDetailPage() {
  const { tournamentId } = useParams()
  const navigate = useNavigate()
  const state = useCricketState()
  const dispatch = useCricketDispatch()
  const saveTournamentsNow = useSaveTournamentsNow()

  const tournament = state?.tournaments?.find(t => t.id === tournamentId)

  // Add Match modal state
  const [showAddMatch, setShowAddMatch] = useState(false)
  const [teamsOpen, setTeamsOpen] = useState(false)
  const [showAddTeamModal, setShowAddTeamModal] = useState(false)
  const [newTeamName, setNewTeamName] = useState('')
  const [playerNameByTeam, setPlayerNameByTeam] = useState({})
  const [newTeamAId, setNewTeamAId] = useState('')
  const [newTeamBId, setNewTeamBId] = useState('')
  const [newOvers, setNewOvers] = useState('')
  const [newBalls, setNewBalls] = useState('')
  const [newMatchIsFinal, setNewMatchIsFinal] = useState(false)
  const [addMatchSaving, setAddMatchSaving] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)

  if (!tournament) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 dark:text-gray-400">Tournament not found.</p>
        <Link to="/"><Button className="mt-4" variant="secondary">Go Home</Button></Link>
      </div>
    )
  }

  const handleDeleteTournament = () => {
    if (!window.confirm(`Delete "${tournament.name}"? This cannot be undone.`)) return
    dispatch({ type: ACTIONS.DELETE_TOURNAMENT, payload: { tournamentId } })
    navigate('/')
  }

  const handleAddTeam = () => {
    const trimmed = newTeamName.trim()
    if (!trimmed) return
    dispatch({
      type: ACTIONS.ADD_TEAM,
      payload: {
        tournamentId,
        team: { id: generateId(), name: trimmed, players: [] },
      },
    })
    setShowAddTeamModal(false)
    setNewTeamName('')
    setTeamsOpen(true)
  }

  const handleAddPlayerToTeam = (teamId) => {
    const trimmed = (playerNameByTeam[teamId] || '').trim()
    if (!trimmed) return
    dispatch({
      type: ACTIONS.ADD_PLAYER,
      payload: {
        tournamentId,
        teamId,
        player: { id: generateId(), name: trimmed },
      },
    })
    setPlayerNameByTeam(prev => ({ ...prev, [teamId]: '' }))
  }

  const openAddMatch = () => {
    setNewTeamAId(tournament.teams[0]?.id ?? '')
    setNewTeamBId(tournament.teams[1]?.id ?? '')
    setNewOvers(String(tournament.defaultOversPerInnings))
    setNewBalls(String(tournament.defaultBallsPerOver))
    setNewMatchIsFinal(false)
    setShowAddMatch(true)
  }

  const handleAddMatch = async () => {
    if (!newTeamAId || !newTeamBId || newTeamAId === newTeamBId) return
    const tA = tournament.teams.find(t => t.id === newTeamAId)
    const tB = tournament.teams.find(t => t.id === newTeamBId)
    const isFinal = Boolean(newMatchIsFinal)
    const clearedMatches = isFinal
      ? tournament.matches.map((m) => ({ ...m, isFinal: false }))
      : tournament.matches
    const match = {
      id: generateId(),
      name: `${tA.name} vs ${tB.name}`,
      teamAId: newTeamAId,
      teamBId: newTeamBId,
      oversPerInnings: Number(newOvers) || tournament.defaultOversPerInnings,
      ballsPerOver: Number(newBalls) || tournament.defaultBallsPerOver,
      status: 'upcoming',
      createdAt: new Date().toISOString(),
      innings: { first: null, second: null },
      result: null,
      isFinal,
    }
    const nextTournaments = state.tournaments.map((t) =>
      t.id === tournamentId ? { ...t, matches: [...clearedMatches, match] } : t,
    )
    setAddMatchSaving(true)
    try {
      await saveTournamentsNow(nextTournaments)
      dispatch({ type: ACTIONS.ADD_MATCH, payload: { tournamentId, match } })
      setShowAddMatch(false)
    } catch {
      window.alert(
        'Could not save the new match to the database. Check that cricket-api is running and try again.',
      )
    } finally {
      setAddMatchSaving(false)
    }
  }

  const getTeamName = (id) => tournament.teams.find(t => t.id === id)?.name ?? 'Unknown'

  const getMatchScore = (match) => {
    const parts = []
    if (match.innings.first) {
      const s = computeInningsSummary(match.innings.first.balls, match.ballsPerOver)
      parts.push(`${getTeamName(match.innings.first.battingTeamId)}: ${s.totalRuns}/${s.wickets} (${s.oversString})`)
    }
    if (match.innings.second) {
      const s = computeInningsSummary(match.innings.second.balls, match.ballsPerOver)
      parts.push(`${getTeamName(match.innings.second.battingTeamId)}: ${s.totalRuns}/${s.wickets} (${s.oversString})`)
    }
    if (match.superOver?.innings?.first?.balls?.length) {
      const s = computeInningsSummary(match.superOver.innings.first.balls, match.ballsPerOver)
      parts.push(`SO ${getTeamName(match.superOver.innings.first.battingTeamId)}: ${s.totalRuns}/${s.wickets}`)
    }
    if (match.superOver?.innings?.second?.balls?.length) {
      const s = computeInningsSummary(match.superOver.innings.second.balls, match.ballsPerOver)
      parts.push(`SO ${getTeamName(match.superOver.innings.second.battingTeamId)}: ${s.totalRuns}/${s.wickets}`)
    }
    return parts
  }

  const canAddMatch = newTeamAId && newTeamBId && newTeamAId !== newTeamBId

  const { batting, bowling } = computeTournamentLeaderboards(tournament)
  const topRuns = batting[0]
  const topWickets = bowling[0]
  const topSixes = batting.length ? [...batting].sort((a, b) => b.sixes - a.sixes)[0] : null
  const topFours = batting.length ? [...batting].sort((a, b) => b.fours - a.fours)[0] : null
  const teamById = Object.fromEntries((tournament.teams ?? []).map((t) => [t.id, t]))
  const finalOutcome = getTournamentFinalOutcome(tournament)

  return (
    <div className="space-y-6">
      {/* Sticky below fixed navbar — breadcrumb + title + actions stay visible when scrolling */}
      <div className="sticky top-14 z-40 -mx-3 sm:-mx-6 px-3 sm:px-6 py-3 mb-2 space-y-1 bg-gray-50/95 dark:bg-gray-950/95 backdrop-blur-md border-b border-gray-200/70 dark:border-gray-700/70 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1 text-sm text-gray-400">
              <Link to="/" className="hover:text-gray-600 dark:hover:text-gray-300 shrink-0">Home</Link>
              <span className="text-gray-300 dark:text-gray-600">/</span>
              <span className="text-gray-700 dark:text-gray-300 font-medium truncate">{tournament.name}</span>
            </nav>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">{tournament.name}</h1>
            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              <Badge status={tournament.format} />
              {tournament.venue && <span>{tournament.venue}</span>}
              {tournament.date && <span>· {formatDate(tournament.date)}</span>}
              <span>· {tournament.defaultOversPerInnings} overs</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            <Link to={`/tournaments/${tournamentId}/points`}>
              <Button size="sm" variant="secondary">Points table</Button>
            </Link>
            <Link to={`/tournaments/${tournamentId}/stats`}>
              <Button size="sm" variant="secondary">Stats</Button>
            </Link>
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
                  window.alert('Could not generate PDF. Try again.')
                } finally {
                  setPdfBusy(false)
                }
              }}
            >
              {pdfBusy ? 'PDF…' : 'PDF report'}
            </Button>
            <button
              type="button"
              onClick={handleDeleteTournament}
              className="text-xs text-gray-400 hover:text-danger-500 transition-colors"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <Card>
          <p className="text-xs text-gray-400 uppercase tracking-wide truncate">Teams</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1">{tournament.teams.length}</p>
        </Card>
        <Card>
          <p className="text-xs text-gray-400 uppercase tracking-wide truncate">Matches</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1">{tournament.matches.length}</p>
        </Card>
        <Card>
          <p className="text-xs text-gray-400 uppercase tracking-wide truncate">Completed</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1">
            {tournament.matches.filter(m => m.status === 'completed').length}
          </p>
        </Card>
      </div>

      {finalOutcome?.kind === 'winner' && (
        <div className="rounded-xl border-2 border-accent-400 dark:border-accent-500 bg-gradient-to-r from-accent-50 to-primary-50 dark:from-accent-950/40 dark:to-primary-950/30 px-4 py-4 sm:px-6 sm:py-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-300">Tournament final — champion</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1">{finalOutcome.winnerName}</p>
          {finalOutcome.description ? (
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{finalOutcome.description}</p>
          ) : null}
        </div>
      )}
      {finalOutcome?.kind === 'tie' && (
        <div className="rounded-xl border border-warning-300 dark:border-warning-600 bg-warning-50 dark:bg-warning-900/20 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-warning-800 dark:text-warning-200">Tournament final</p>
          <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mt-1">{finalOutcome.description}</p>
        </div>
      )}
      {finalOutcome?.kind === 'pending' && (
        <div className="rounded-lg border border-primary-200 dark:border-primary-800 bg-primary-50/50 dark:bg-primary-900/15 px-4 py-3">
          <p className="text-xs font-semibold text-primary-700 dark:text-primary-300">Tournament final</p>
          <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">
            {getTeamName(finalOutcome.match.teamAId)} vs {getTeamName(finalOutcome.match.teamBId)} — result pending
          </p>
        </div>
      )}

      {/* Special stats — same leaders as full Stats page */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-base font-semibold text-gray-700 dark:text-gray-300">Special stats</h2>
          <Link
            to={`/tournaments/${tournamentId}/stats`}
            className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline shrink-0"
          >
            View all stats
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
          <LeaderPill
            tournamentId={tournamentId}
            label="Most runs"
            value={topRuns ? topRuns.runs : '—'}
            sub={topRuns ? formatPlayerNameWithCaptain(topRuns.playerName, topRuns.playerId, teamById[topRuns.teamId]) : undefined}
            playerId={topRuns?.playerId}
          />
          <LeaderPill
            tournamentId={tournamentId}
            label="Most wickets"
            value={topWickets ? topWickets.wickets : '—'}
            sub={topWickets ? formatPlayerNameWithCaptain(topWickets.playerName, topWickets.playerId, teamById[topWickets.teamId]) : undefined}
            playerId={topWickets?.playerId}
          />
          <LeaderPill
            tournamentId={tournamentId}
            label="Most sixes"
            value={topSixes ? topSixes.sixes : '—'}
            sub={topSixes ? formatPlayerNameWithCaptain(topSixes.playerName, topSixes.playerId, teamById[topSixes.teamId]) : undefined}
            playerId={topSixes?.playerId}
          />
          <LeaderPill
            tournamentId={tournamentId}
            label="Most fours"
            value={topFours ? topFours.fours : '—'}
            sub={topFours ? formatPlayerNameWithCaptain(topFours.playerName, topFours.playerId, teamById[topFours.teamId]) : undefined}
            playerId={topFours?.playerId}
          />
        </div>
      </div>

      {/* Teams */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 bg-gray-50 dark:bg-gray-800/60">
          <button
            type="button"
            onClick={() => setTeamsOpen(o => !o)}
            className="flex items-center gap-2 min-w-0 flex-1 text-left hover:bg-gray-100/80 dark:hover:bg-gray-700/40 -my-1 py-1 px-1 rounded-lg transition-colors"
          >
            <span className="text-base font-semibold text-gray-700 dark:text-gray-200">Teams</span>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400">
              {tournament.teams.length}
            </span>
            <svg
              className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${teamsOpen ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <Button
            size="sm"
            variant="secondary"
            className="shrink-0"
            onClick={() => {
              setNewTeamName('')
              setShowAddTeamModal(true)
            }}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add team
          </Button>
        </div>

        {teamsOpen && (
          tournament.teams.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">No teams yet. Add a team to get started.</p>
              <Button
                size="sm"
                onClick={() => {
                  setNewTeamName('')
                  setShowAddTeamModal(true)
                }}
              >
                Add team
              </Button>
            </div>
          ) : (
          <div className="p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tournament.teams.map(team => {
            const cap = getCaptainForTeam(team)
            return (
            <div
              key={team.id}
              role="link"
              tabIndex={0}
              aria-label={`Open team ${team.name}`}
              className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-950 cursor-pointer"
              onClick={() => navigate(`/tournaments/${tournamentId}/teams/${team.id}`)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  navigate(`/tournaments/${tournamentId}/teams/${team.id}`)
                }
              }}
            >
              <Card className="hover:shadow-md hover:border-primary-300 dark:hover:border-primary-700 transition-all h-full">
                <h3 className="font-semibold text-gray-900 dark:text-white">{team.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{team.players.length} players</p>
                {cap && (
                  <p className="text-xs text-primary-600 dark:text-primary-400 mt-1 font-medium">
                    Captain: {cap.name}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-1">
                  {team.players.slice(0, 5).map(p => (
                    <Link
                      key={p.id}
                      to={`/tournaments/${tournamentId}/players/${p.id}`}
                      onClick={e => e.stopPropagation()}
                      className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded-full text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors"
                    >
                      {formatPlayerNameWithCaptain(p.name, p.id, team)}
                    </Link>
                  ))}
                  {team.players.length > 5 && (
                    <span className="text-xs text-gray-400">+{team.players.length - 5} more</span>
                  )}
                </div>
                <div
                  role="presentation"
                  onClick={e => e.stopPropagation()}
                  onMouseDown={e => e.stopPropagation()}
                  onKeyDown={e => e.stopPropagation()}
                  className="mt-3 flex flex-wrap gap-2 items-end"
                >
                  <Input
                    className="flex-1 min-w-[8rem]"
                    placeholder="Player name"
                    value={playerNameByTeam[team.id] ?? ''}
                    onChange={e =>
                      setPlayerNameByTeam(prev => ({ ...prev, [team.id]: e.target.value }))
                    }
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddPlayerToTeam(team.id)
                      }
                    }}
                  />
                  <Button
                    size="sm"
                    type="button"
                    onClick={() => handleAddPlayerToTeam(team.id)}
                    disabled={!(playerNameByTeam[team.id] || '').trim()}
                  >
                    Add player
                  </Button>
                </div>
              </Card>
            </div>
            )
          })}
          </div>
          )
        )}
      </div>

      {/* Matches */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-700 dark:text-gray-300">Matches</h2>
          {tournament.teams.length >= 2 && (
            <Button size="sm" onClick={openAddMatch}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Match
            </Button>
          )}
        </div>

        {tournament.matches.length === 0 ? (
          <EmptyState
            title="No matches yet"
            description="Add a match between two teams to get started."
            action={
              tournament.teams.length >= 2
                ? <Button size="sm" onClick={openAddMatch}>Add Match</Button>
                : <p className="text-xs text-gray-400">Add at least 2 teams first.</p>
            }
          />
        ) : (
          <div className="space-y-3">
            {tournament.matches.map((match, i) => {
              const isLiveScoring =
                match.status === 'innings1' || match.status === 'innings2'
                || match.status === 'so_innings1' || match.status === 'so_innings2'
              const needsSuperOverSetup = match.status === 'super_over'
              const scores = getMatchScore(match)
              return (
                <Card key={match.id} className="hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs font-medium text-gray-400">Match {i + 1}</span>
                        <Badge status={match.status} />
                        {match.isFinal && (
                          <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">Final</Badge>
                        )}
                      </div>
                      <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">
                        {getTeamName(match.teamAId)} <span className="text-gray-400">vs</span> {getTeamName(match.teamBId)}
                      </h3>
                      {scores.length > 0 ? (
                        <div className="mt-1 space-y-0.5">
                          {scores.map((s, idx) => (
                            <p key={idx} className="text-xs text-gray-500 dark:text-gray-400">{s}</p>
                          ))}
                          {match.result && (
                            <p className="text-xs font-semibold text-accent-600 dark:text-accent-400 mt-1">
                              {match.result.description}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400 mt-0.5">{match.oversPerInnings} overs · {match.ballsPerOver} bpo</p>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                      {isLiveScoring && (
                        <Link to={`/tournaments/${tournamentId}/matches/${match.id}/score`}>
                          <Button size="sm" variant="danger">Score</Button>
                        </Link>
                      )}
                      {needsSuperOverSetup && (
                        <Link to={`/tournaments/${tournamentId}/matches/${match.id}`}>
                          <Button size="sm" variant="accent">Super over</Button>
                        </Link>
                      )}
                      {match.status === 'upcoming' && (
                        <Link to={`/tournaments/${tournamentId}/matches/${match.id}`}>
                          <Button size="sm">Start</Button>
                        </Link>
                      )}
                      {(match.status === 'completed' || isLiveScoring || needsSuperOverSetup) && (
                        <Link to={`/tournaments/${tournamentId}/matches/${match.id}/scorecard`}>
                          <Button size="sm" variant="secondary">Scorecard</Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Add Team Modal */}
      <Modal isOpen={showAddTeamModal} onClose={() => setShowAddTeamModal(false)} title="Add team" size="sm">
        <div className="space-y-4">
          <Input
            label="Team name"
            value={newTeamName}
            onChange={e => setNewTeamName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleAddTeam()
            }}
            autoFocus
          />
          <div className="flex gap-3 pt-1">
            <Button variant="secondary" onClick={() => setShowAddTeamModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleAddTeam} disabled={!newTeamName.trim()} className="flex-1">Add team</Button>
          </div>
        </div>
      </Modal>

      {/* Add Match Modal */}
      <Modal isOpen={showAddMatch} onClose={() => setShowAddMatch(false)} title="Add Match" size="sm">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Team A</label>
            <select
              value={newTeamAId}
              onChange={e => setNewTeamAId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {tournament.teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Team B</label>
            <select
              value={newTeamBId}
              onChange={e => setNewTeamBId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {tournament.teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {newTeamAId === newTeamBId && (
              <p className="text-xs text-danger-500 mt-1">Teams must be different.</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Overs"
              type="number"
              min={1}
              value={newOvers}
              onChange={e => setNewOvers(e.target.value)}
            />
            <Input
              label="Balls / Over"
              type="number"
              min={1}
              max={10}
              value={newBalls}
              onChange={e => setNewBalls(e.target.value)}
            />
          </div>
          <label className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-900/30 px-3 py-2.5">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              checked={newMatchIsFinal}
              onChange={(e) => setNewMatchIsFinal(e.target.checked)}
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              <strong className="text-gray-900 dark:text-white">Tournament final</strong>
              <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                When this match completes, the winner is shown here and on the PDF report. Only one final per tournament (others are unchecked).
              </span>
            </span>
          </label>
          <div className="flex gap-3 pt-1">
            <Button variant="secondary" onClick={() => setShowAddMatch(false)} className="flex-1">Cancel</Button>
            <Button
              onClick={() => void handleAddMatch()}
              disabled={!canAddMatch || addMatchSaving}
              className="flex-1"
            >
              {addMatchSaving ? 'Saving…' : 'Add Match'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
