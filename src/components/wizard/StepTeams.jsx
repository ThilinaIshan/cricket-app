import { useState } from 'react'
import Input from '../ui/Input'
import Button from '../ui/Button'
import { generateId } from '../../utils/helpers'

export default function StepTeams({ teams, onChange }) {
  const [newName, setNewName] = useState('')

  const addTeam = () => {
    const trimmed = newName.trim()
    if (!trimmed) return
    onChange([...teams, { id: generateId(), name: trimmed, players: [] }])
    setNewName('')
  }

  const removeTeam = (id) => onChange(teams.filter(t => t.id !== id))

  const handleKey = (e) => { if (e.key === 'Enter') { e.preventDefault(); addTeam() } }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500 dark:text-gray-400">Add at least 2 teams to your tournament.</p>

      {/* Existing teams */}
      <div className="space-y-2">
        {teams.map((team, i) => (
          <div key={team.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 text-xs font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{team.name}</span>
            </div>
            <button
              onClick={() => removeTeam(team.id)}
              className="text-gray-400 hover:text-danger-500 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {/* Add team */}
      <div className="flex gap-2">
        <Input
          className="flex-1"
          placeholder="Team name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={handleKey}
        />
        <Button onClick={addTeam} disabled={!newName.trim()}>Add</Button>
      </div>
    </div>
  )
}
