import { useState } from 'react'
import Button from '../ui/Button'
import Input from '../ui/Input'
import { generateId } from '../../utils/helpers'

export default function StepMatches({ matches, teams, defaultOvers, defaultBallsPerOver, onChange }) {
  const [teamAId, setTeamAId] = useState(teams[0]?.id ?? '')
  const [teamBId, setTeamBId] = useState(teams[1]?.id ?? '')
  const [overs, setOvers] = useState(defaultOvers)
  const [balls, setBalls] = useState(defaultBallsPerOver)
  const [addAsFinal, setAddAsFinal] = useState(false)

  const addMatch = () => {
    if (!teamAId || !teamBId || teamAId === teamBId) return
    const teamA = teams.find(t => t.id === teamAId)
    const teamB = teams.find(t => t.id === teamBId)
    const name = `${teamA.name} vs ${teamB.name}`
    const isFinal = Boolean(addAsFinal)
    const base = isFinal ? matches.map((m) => ({ ...m, isFinal: false })) : matches
    onChange([
      ...base,
      {
        id: generateId(),
        name,
        teamAId,
        teamBId,
        oversPerInnings: Number(overs),
        ballsPerOver: Number(balls),
        status: 'upcoming',
        createdAt: new Date().toISOString(),
        innings: { first: null, second: null },
        result: null,
        isFinal,
      },
    ])
  }

  const removeMatch = (id) => onChange(matches.filter(m => m.id !== id))

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500 dark:text-gray-400">Create match fixtures between your teams.</p>

      {/* Existing matches */}
      {matches.length > 0 && (
        <div className="space-y-2">
          {matches.map((m, i) => {
            const tA = teams.find(t => t.id === m.teamAId)
            const tB = teams.find(t => t.id === m.teamBId)
            return (
              <div key={m.id} className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600">
                <div>
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    Match {i + 1}: {tA?.name} vs {tB?.name}
                  </span>
                  <span className="text-xs text-gray-400 ml-2">{m.oversPerInnings} ov · {m.ballsPerOver} bpo</span>
                  {m.isFinal && (
                    <span className="ml-2 text-xs font-semibold text-amber-700 dark:text-amber-300">Final</span>
                  )}
                </div>
                <button onClick={() => removeMatch(m.id)} className="text-gray-400 hover:text-danger-500 transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Add match form */}
      <div className="p-4 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 space-y-3">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Add Match</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Team A</label>
            <select
              value={teamAId}
              onChange={e => setTeamAId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Team B</label>
            <select
              value={teamBId}
              onChange={e => setTeamBId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Overs"
            type="number"
            min={1}
            value={overs}
            onChange={e => setOvers(e.target.value)}
          />
          <Input
            label="Balls per Over"
            type="number"
            min={1}
            max={10}
            value={balls}
            onChange={e => setBalls(e.target.value)}
          />
        </div>
        <label className="flex items-start gap-2 cursor-pointer text-sm text-gray-700 dark:text-gray-300">
          <input
            type="checkbox"
            checked={addAsFinal}
            onChange={(e) => setAddAsFinal(e.target.checked)}
            className="mt-1 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          <span>
            This is the <strong>tournament final</strong>. Only one final per tournament; marking this clears the flag on other fixtures.
          </span>
        </label>
        <Button
          variant="secondary"
          onClick={addMatch}
          disabled={!teamAId || !teamBId || teamAId === teamBId}
          className="w-full"
        >
          + Add Match
        </Button>
        {teamAId === teamBId && (
          <p className="text-xs text-danger-500">Team A and Team B must be different.</p>
        )}
      </div>
    </div>
  )
}
