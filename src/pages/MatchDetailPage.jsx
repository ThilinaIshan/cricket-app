import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { useCricketState, useCricketDispatch, ACTIONS } from '../context/CricketContext'
import { computeCatchesByPlayerForMatch, computeInningsSummary } from '../utils/scorecardCalculators'
import { getCaptainForTeam } from '../utils/helpers'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import Modal from '../components/ui/Modal'
import Select from '../components/ui/Select'

export default function MatchDetailPage() {
  const { tournamentId, matchId } = useParams()
  const navigate = useNavigate()
  const state = useCricketState()
  const dispatch = useCricketDispatch()

  const tournament = state?.tournaments?.find(t => t.id === tournamentId)
  const match = tournament?.matches?.find(m => m.id === matchId)

  const [showStartModal, setShowStartModal] = useState(false)
  const [showStartSoModal, setShowStartSoModal] = useState(false)
  const [inningsKey, setInningsKey] = useState('first')
  const [soInningsKey, setSoInningsKey] = useState('first')
  const [battingTeamId, setBattingTeamId] = useState('')
  const [strikerId, setStrikerId] = useState('')
  const [nonStrikerId, setNonStrikerId] = useState('')
  const [bowlerId, setBowlerId] = useState('')

  if (!match) return (
    <div className="text-center py-20">
      <p className="text-gray-500 dark:text-gray-400">Match not found.</p>
      <Link to={`/tournaments/${tournamentId}`}><Button className="mt-4" variant="secondary">Back</Button></Link>
    </div>
  )

  const teamA = tournament.teams.find(t => t.id === match.teamAId)
  const teamB = tournament.teams.find(t => t.id === match.teamBId)
  const capA = getCaptainForTeam(teamA)
  const capB = getCaptainForTeam(teamB)

  const openStartInnings = (key) => {
    setInningsKey(key)
    const defaultBatting = key === 'first' ? match.teamAId : match.teamBId
    setBattingTeamId(defaultBatting)
    setStrikerId('')
    setNonStrikerId('')
    setBowlerId('')
    setShowStartModal(true)
  }

  const handleStartInnings = () => {
    const bowlingTeamId = battingTeamId === match.teamAId ? match.teamBId : match.teamAId
    dispatch({
      type: ACTIONS.START_INNINGS,
      payload: { tournamentId, matchId, inningsKey, battingTeamId, bowlingTeamId, strikerId, nonStrikerId, bowlerId },
    })
    setShowStartModal(false)
    navigate(`/tournaments/${tournamentId}/matches/${matchId}/score`)
  }

  const openStartSuperOver = (key) => {
    setSoInningsKey(key)
    if (key === 'first') {
      setBattingTeamId(match.teamBId)
    } else {
      const firstBat = match.superOver?.innings?.first?.battingTeamId
      setBattingTeamId(firstBat === match.teamAId ? match.teamBId : match.teamAId)
    }
    setStrikerId('')
    setNonStrikerId('')
    setBowlerId('')
    setShowStartSoModal(true)
  }

  const handleStartSuperOverInnings = () => {
    const bowlingTeamIdSo = battingTeamId === match.teamAId ? match.teamBId : match.teamAId
    dispatch({
      type: ACTIONS.START_SUPER_OVER_INNINGS,
      payload: {
        tournamentId,
        matchId,
        inningsKey: soInningsKey,
        battingTeamId,
        bowlingTeamId: bowlingTeamIdSo,
        strikerId,
        nonStrikerId,
        bowlerId,
      },
    })
    setShowStartSoModal(false)
    navigate(`/tournaments/${tournamentId}/matches/${matchId}/score`)
  }

  const battingTeam = tournament.teams.find(t => t.id === battingTeamId)
  const bowlingTeamId = battingTeamId === match.teamAId ? match.teamBId : match.teamAId
  const bowlingTeam = tournament.teams.find(t => t.id === bowlingTeamId)

  const canStart = strikerId && nonStrikerId && bowlerId && strikerId !== nonStrikerId

  const matchCatches = computeCatchesByPlayerForMatch(tournament, match)

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-1.5 text-sm text-gray-400">
        <Link to="/" className="hover:text-gray-600 dark:hover:text-gray-300">Home</Link>
        <span>/</span>
        <Link to={`/tournaments/${tournamentId}`} className="hover:text-gray-600 dark:hover:text-gray-300 truncate max-w-[120px] sm:max-w-none">{tournament.name}</Link>
        <span>/</span>
        <span className="text-gray-700 dark:text-gray-300 font-medium">{match.name}</span>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white flex-1 min-w-0">{match.name}</h1>
        <div className="flex items-center gap-2 shrink-0">
          {match.isFinal && (
            <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">Final</Badge>
          )}
          <Badge status={match.status} />
        </div>
      </div>

      <Card>
        <div className="text-sm text-gray-500 dark:text-gray-400 space-y-1">
          <p>{match.oversPerInnings} overs per innings · {match.ballsPerOver} balls per over</p>
          {(teamA || teamB) && (
            <div className="pt-2 mt-2 border-t border-gray-100 dark:border-gray-700 text-xs space-y-1">
              {teamA && (
                <p>
                  <span className="font-medium text-gray-700 dark:text-gray-300">{teamA.name}</span>
                  {capA ? <span className="text-gray-500"> · Capt. {capA.name}</span> : null}
                </p>
              )}
              {teamB && (
                <p>
                  <span className="font-medium text-gray-700 dark:text-gray-300">{teamB.name}</span>
                  {capB ? <span className="text-gray-500"> · Capt. {capB.name}</span> : null}
                </p>
              )}
            </div>
          )}
        </div>
      </Card>

      {matchCatches.length > 0 && (
        <Card>
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">Catches (caught)</p>
          <ul className="text-sm space-y-1.5">
            {matchCatches.map(r => (
              <li key={r.playerId} className="flex items-center justify-between gap-2">
                <Link
                  to={`/tournaments/${tournamentId}/players/${r.playerId}`}
                  className="font-medium text-primary-600 dark:text-primary-400 hover:underline truncate"
                >
                  {r.playerName}
                </Link>
                <span className="shrink-0 tabular-nums font-semibold text-gray-900 dark:text-white">{r.catches}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Innings status */}
      {(['first', 'second']).map((key) => {
        const inn = match.innings[key]
        const label = key === 'first' ? '1st Innings' : '2nd Innings'
        const isActive = (key === 'first' && match.status === 'innings1') || (key === 'second' && match.status === 'innings2')
        const isComplete = inn?.isCompleted

        return (
          <Card key={key}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">{label}</p>
                {inn ? (
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {tournament.teams.find(t => t.id === inn.battingTeamId)?.name} batting
                  </p>
                ) : (
                  <p className="text-sm text-gray-400">Not started</p>
                )}
              </div>
              <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
                {isActive && !isComplete && (
                  <Link to={`/tournaments/${tournamentId}/matches/${matchId}/score`}>
                    <Button size="sm" variant="danger">Resume Scoring</Button>
                  </Link>
                )}
                {isActive && (
                  <Link to={`/tournaments/${tournamentId}/matches/${matchId}/scorecard`}>
                    <Button size="sm" variant="secondary">View</Button>
                  </Link>
                )}
                {!inn && key === 'first' && match.status === 'upcoming' && (
                  <Button size="sm" onClick={() => openStartInnings('first')}>Start</Button>
                )}
                {!inn && key === 'second' && match.status !== 'upcoming' && match.innings.first?.isCompleted && (
                  <Button size="sm" onClick={() => openStartInnings('second')}>Start 2nd Inn</Button>
                )}
                {isActive && !isComplete && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      dispatch({ type: ACTIONS.END_INNINGS, payload: { tournamentId, matchId, inningsKey: key } })
                      if (key === 'second') {
                        dispatch({ type: ACTIONS.COMPLETE_MATCH, payload: { tournamentId, matchId } })
                      }
                    }}
                  >
                    End Innings
                  </Button>
                )}
              </div>
            </div>
          </Card>
        )
      })}

      {/* Super over (after a tie) */}
      {(match.status === 'super_over' || match.status === 'so_innings1' || match.status === 'so_innings2'
        || (match.status === 'completed' && match.superOver?.innings?.first)) && (
        <Card>
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">Super over</p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
            One over per side ({match.ballsPerOver} legal balls). Use live scoring as usual; the app stops after one over per innings.
          </p>
          {(['first', 'second']).map((key) => {
            const inn = match.superOver?.innings?.[key]
            const label = key === 'first' ? '1st super over' : '2nd super over'
            const isSoActive = (key === 'first' && match.status === 'so_innings1') || (key === 'second' && match.status === 'so_innings2')
            const isComplete = inn?.isCompleted
            const soSummary = inn?.balls?.length
              ? computeInningsSummary(inn.balls, match.ballsPerOver)
              : null

            return (
              <div key={key} className="flex items-start justify-between gap-3 py-2 border-t border-gray-100 dark:border-gray-700 first:border-t-0 first:pt-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{label}</p>
                  {soSummary ? (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {tournament.teams.find(t => t.id === inn.battingTeamId)?.name}: {soSummary.totalRuns}/{soSummary.wickets} ({soSummary.oversString})
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">Not started</p>
                  )}
                </div>
                <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
                  {isSoActive && !isComplete && (
                    <>
                      <Link to={`/tournaments/${tournamentId}/matches/${matchId}/score`}>
                        <Button size="sm" variant="danger">Score</Button>
                      </Link>
                      <Link to={`/tournaments/${tournamentId}/matches/${matchId}/scorecard`}>
                        <Button size="sm" variant="secondary">View</Button>
                      </Link>
                    </>
                  )}
                  {match.status === 'super_over' && key === 'first' && !inn && (
                    <Button size="sm" onClick={() => openStartSuperOver('first')}>Start</Button>
                  )}
                  {match.status === 'super_over' && key === 'second' && match.superOver?.innings?.first?.isCompleted && !inn && (
                    <Button size="sm" onClick={() => openStartSuperOver('second')}>Start 2nd</Button>
                  )}
                </div>
              </div>
            )
          })}
        </Card>
      )}

      {match.status === 'completed' && (
        <div className="flex justify-center">
          <Link to={`/tournaments/${tournamentId}/matches/${matchId}/scorecard`}>
            <Button>View Full Scorecard</Button>
          </Link>
        </div>
      )}

      {/* Start innings modal */}
      <Modal
        isOpen={showStartModal}
        onClose={() => setShowStartModal(false)}
        title={inningsKey === 'first' ? 'Start 1st Innings' : 'Start 2nd Innings'}
        size="md"
      >
        <div className="space-y-4">
          <Select
            label="Batting Team"
            value={battingTeamId}
            onChange={e => { setBattingTeamId(e.target.value); setStrikerId(''); setNonStrikerId('') }}
          >
            <option value={match.teamAId}>{teamA?.name}</option>
            <option value={match.teamBId}>{teamB?.name}</option>
          </Select>

          <Select
            label="Opening Striker"
            value={strikerId}
            onChange={e => setStrikerId(e.target.value)}
          >
            <option value="">-- Select striker --</option>
            {battingTeam?.players.map(p => (
              <option key={p.id} value={p.id} disabled={p.id === nonStrikerId}>{p.name}</option>
            ))}
          </Select>

          <Select
            label="Non-Striker"
            value={nonStrikerId}
            onChange={e => setNonStrikerId(e.target.value)}
          >
            <option value="">-- Select non-striker --</option>
            {battingTeam?.players.map(p => (
              <option key={p.id} value={p.id} disabled={p.id === strikerId}>{p.name}</option>
            ))}
          </Select>

          <Select
            label={`Opening Bowler (${bowlingTeam?.name})`}
            value={bowlerId}
            onChange={e => setBowlerId(e.target.value)}
          >
            <option value="">-- Select bowler --</option>
            {bowlingTeam?.players.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowStartModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleStartInnings} disabled={!canStart} className="flex-1">Start</Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showStartSoModal}
        onClose={() => setShowStartSoModal(false)}
        title={soInningsKey === 'first' ? 'Super over — 1st innings' : 'Super over — 2nd innings'}
        size="md"
      >
        <div className="space-y-4">
          <Select
            label="Batting Team"
            value={battingTeamId}
            onChange={e => { setBattingTeamId(e.target.value); setStrikerId(''); setNonStrikerId('') }}
          >
            <option value={match.teamAId}>{teamA?.name}</option>
            <option value={match.teamBId}>{teamB?.name}</option>
          </Select>

          <Select
            label="Striker"
            value={strikerId}
            onChange={e => setStrikerId(e.target.value)}
          >
            <option value="">-- Select striker --</option>
            {battingTeam?.players.map(p => (
              <option key={p.id} value={p.id} disabled={p.id === nonStrikerId}>{p.name}</option>
            ))}
          </Select>

          <Select
            label="Non-Striker"
            value={nonStrikerId}
            onChange={e => setNonStrikerId(e.target.value)}
          >
            <option value="">-- Select non-striker --</option>
            {battingTeam?.players.map(p => (
              <option key={p.id} value={p.id} disabled={p.id === strikerId}>{p.name}</option>
            ))}
          </Select>

          <Select
            label={`Bowler (${bowlingTeam?.name})`}
            value={bowlerId}
            onChange={e => setBowlerId(e.target.value)}
          >
            <option value="">-- Select bowler --</option>
            {bowlingTeam?.players.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowStartSoModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleStartSuperOverInnings} disabled={!canStart} className="flex-1">Start</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
