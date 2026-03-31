import Input from '../ui/Input'
import Select from '../ui/Select'

export default function StepTournamentInfo({ data, onChange }) {
  const set = (field) => (e) => onChange({ ...data, [field]: e.target.value })

  return (
    <div className="space-y-4">
      <Input label="Tournament Name *" placeholder="e.g. Premier League 2026" value={data.name} onChange={set('name')} />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Date" type="date" value={data.date} onChange={set('date')} />
        <Input label="Venue" placeholder="e.g. Central Park Ground" value={data.venue} onChange={set('venue')} />
      </div>
      <Select label="Format" value={data.format} onChange={set('format')}>
        <option value="league">League</option>
        <option value="knockout">Knockout</option>
      </Select>
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Default Overs per Innings"
          type="number"
          min={1}
          max={100}
          value={data.defaultOversPerInnings}
          onChange={set('defaultOversPerInnings')}
        />
        <Input
          label="Balls per Over"
          type="number"
          min={1}
          max={10}
          value={data.defaultBallsPerOver}
          onChange={set('defaultBallsPerOver')}
        />
      </div>
    </div>
  )
}
