import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCricketState, useCricketDispatch, ACTIONS } from '../context/CricketContext'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import { generateId } from '../utils/helpers'

export default function TeamDetailPage() {
  const { tournamentId, teamId } = useParams()
  const state = useCricketState()
  const dispatch = useCricketDispatch()

  const tournament = state?.tournaments?.find(t => t.id === tournamentId)
  const team = tournament?.teams?.find(t => t.id === teamId)

  const [newPlayerName, setNewPlayerName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')

  if (!team) return (
    <div className="text-center py-20">
      <p className="text-gray-500 dark:text-gray-400">Team not found.</p>
      <Link to={`/tournaments/${tournamentId}`}><Button className="mt-4" variant="secondary">Back</Button></Link>
    </div>
  )

  const addPlayer = () => {
    const trimmed = newPlayerName.trim()
    if (!trimmed) return
    dispatch({
      type: ACTIONS.ADD_PLAYER,
      payload: { tournamentId, teamId, player: { id: generateId(), name: trimmed } },
    })
    setNewPlayerName('')
  }

  const saveEdit = (playerId) => {
    const trimmed = editName.trim()
    if (!trimmed) return
    dispatch({ type: ACTIONS.EDIT_PLAYER, payload: { tournamentId, teamId, playerId, name: trimmed } })
    setEditingId(null)
  }

  const deletePlayer = (playerId) => {
    dispatch({ type: ACTIONS.DELETE_PLAYER, payload: { tournamentId, teamId, playerId } })
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Link to="/" className="hover:text-gray-600 dark:hover:text-gray-300">Home</Link>
        <span>/</span>
        <Link to={`/tournaments/${tournamentId}`} className="hover:text-gray-600 dark:hover:text-gray-300">{tournament.name}</Link>
        <span>/</span>
        <span className="text-gray-700 dark:text-gray-300 font-medium">{team.name}</span>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{team.name}</h1>

      <Card>
        <h2 className="text-base font-semibold text-gray-800 dark:text-gray-200 mb-1">
          Players ({team.players.length})
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          Select the team captain; they appear as <span className="font-medium">(c)</span> on scorecards and PDFs.
        </p>

        <div className="space-y-2 mb-4">
          {team.players.map((player, i) => (
            <div key={player.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0 gap-2">
              {editingId === player.id ? (
                <div className="flex items-center gap-2 flex-1">
                  <Input
                    className="flex-1"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') saveEdit(player.id); if (e.key === 'Escape') setEditingId(null) }}
                    autoFocus
                  />
                  <Button size="sm" onClick={() => saveEdit(player.id)}>Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                </div>
              ) : (
                <>
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="radio"
                      name={`team-captain-${teamId}`}
                      className="rounded-full border-gray-300 text-primary-600 focus:ring-primary-500 shrink-0"
                      checked={team.captainId === player.id}
                      onChange={() =>
                        dispatch({
                          type: ACTIONS.SET_TEAM_CAPTAIN,
                          payload: { tournamentId, teamId, captainId: player.id },
                        })
                      }
                    />
                    <span className="text-gray-400 mr-1 shrink-0">{i + 1}.</span>
                    <Link
                      to={`/tournaments/${tournamentId}/players/${player.id}`}
                      className="text-primary-600 dark:text-primary-400 hover:underline truncate"
                    >
                      {player.name}
                    </Link>
                    {team.captainId === player.id && (
                      <span className="text-xs font-semibold text-primary-600 dark:text-primary-400 shrink-0">(c)</span>
                    )}
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => { setEditingId(player.id); setEditName(player.name) }}
                      className="p-1 text-gray-400 hover:text-primary-600 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => deletePlayer(player.id)}
                      className="p-1 text-gray-400 hover:text-danger-500 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}

          {team.players.length === 0 && (
            <p className="text-sm text-gray-400 py-4 text-center">No players yet.</p>
          )}
        </div>

        {team.players.length > 0 && team.captainId && (
          <button
            type="button"
            className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-3"
            onClick={() =>
              dispatch({
                type: ACTIONS.SET_TEAM_CAPTAIN,
                payload: { tournamentId, teamId, captainId: null },
              })
            }
          >
            Clear captain
          </button>
        )}

        <div className="flex gap-2">
          <Input
            className="flex-1"
            placeholder="Player name"
            value={newPlayerName}
            onChange={e => setNewPlayerName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') addPlayer() }}
          />
          <Button onClick={addPlayer} disabled={!newPlayerName.trim()}>Add</Button>
        </div>
      </Card>

      <div className="flex justify-start">
        <Link to={`/tournaments/${tournamentId}`}>
          <Button variant="secondary">Back to Tournament</Button>
        </Link>
      </div>
    </div>
  )
}
