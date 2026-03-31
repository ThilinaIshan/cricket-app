import { useState } from 'react'
import Input from '../ui/Input'
import Button from '../ui/Button'
import { generateId } from '../../utils/helpers'

function TeamPlayerEditor({ team, onChange }) {
  const [open, setOpen] = useState(true)
  const [newName, setNewName] = useState('')

  const addPlayer = () => {
    const trimmed = newName.trim()
    if (!trimmed) return
    onChange({ ...team, players: [...team.players, { id: generateId(), name: trimmed }] })
    setNewName('')
  }

  const removePlayer = (id) => {
    const nextPlayers = team.players.filter((p) => p.id !== id)
    const next = { ...team, players: nextPlayers }
    if (team.captainId === id) delete next.captainId
    onChange(next)
  }

  const setCaptainId = (playerId) => {
    onChange({ ...team, captainId: playerId })
  }

  const handleKey = (e) => { if (e.key === 'Enter') { e.preventDefault(); addPlayer() } }

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <span className="font-medium text-sm text-gray-800 dark:text-gray-200">
          {team.name}
          <span className="ml-2 text-xs text-gray-400">({team.players.length} players)</span>
        </span>
        <svg className={`w-4 h-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="px-4 py-3 space-y-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Choose one captain per team (optional). They are shown as <span className="font-medium">(c)</span> on scorecards and reports.
          </p>
          <div className="space-y-1.5">
            {team.players.map((p, i) => (
              <div key={p.id} className="flex items-center gap-2 text-sm py-1">
                <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                  <input
                    type="radio"
                    name={`captain-${team.id}`}
                    className="rounded-full border-gray-300 text-primary-600 focus:ring-primary-500 shrink-0"
                    checked={team.captainId === p.id}
                    onChange={() => setCaptainId(p.id)}
                    title="Set as captain"
                  />
                  <span className="text-gray-700 dark:text-gray-300 truncate">
                    <span className="text-gray-400 mr-2">{i + 1}.</span>
                    {p.name}
                    {team.captainId === p.id && (
                      <span className="ml-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400">(c)</span>
                    )}
                  </span>
                </label>
                <button type="button" onClick={() => removePlayer(p.id)} className="text-gray-300 hover:text-danger-500 transition-colors shrink-0">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
          {team.players.length > 0 && team.captainId && (
            <button
              type="button"
              onClick={() => onChange({ ...team, captainId: undefined })}
              className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            >
              Clear captain
            </button>
          )}
          <div className="flex gap-2">
            <Input
              className="flex-1"
              placeholder="Player name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={handleKey}
            />
            <Button size="sm" onClick={addPlayer} disabled={!newName.trim()}>Add</Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function StepPlayers({ teams, onChange }) {
  const updateTeam = (updated) => {
    onChange(teams.map(t => t.id === updated.id ? updated : t))
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-500 dark:text-gray-400">Add players for each team.</p>
      {teams.map(team => (
        <TeamPlayerEditor key={team.id} team={team} onChange={updateTeam} />
      ))}
    </div>
  )
}
