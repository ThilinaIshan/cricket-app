import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Stepper from '../ui/Stepper'
import Button from '../ui/Button'
import StepTournamentInfo from './StepTournamentInfo'
import StepTeams from './StepTeams'
import StepPlayers from './StepPlayers'
import StepMatches from './StepMatches'
import {
  useCricketDispatch,
  useCricketState,
  useSaveTournamentsNow,
  ACTIONS,
  useCricketTransactionPending,
} from '../../context/CricketContext'
import { generateId } from '../../utils/helpers'
import { wizardCanAdvanceFromStep } from '../../utils/wizardStepGuards'

const STEPS = ['Tournament', 'Teams', 'Players', 'Matches']

const defaultTournamentInfo = {
  name: '',
  date: new Date().toISOString().split('T')[0],
  venue: '',
  format: 'league',
  defaultOversPerInnings: 20,
  defaultBallsPerOver: 6,
}

export default function TournamentWizard() {
  const navigate = useNavigate()
  const state = useCricketState()
  const dispatch = useCricketDispatch()
  const saveTournamentsNow = useSaveTournamentsNow()
  const transactionPending = useCricketTransactionPending()
  const [createBusy, setCreateBusy] = useState(false)

  const [step, setStep] = useState(0)
  const [info, setInfo] = useState(defaultTournamentInfo)
  const [teams, setTeams] = useState([])
  const [matches, setMatches] = useState([])

  const canNext = () =>
    wizardCanAdvanceFromStep(step, { tournamentName: info.name, teamsCount: teams.length })

  const handleNext = () => {
    if (step < STEPS.length - 1) setStep(s => s + 1)
    else void handleCreate()
  }

  const handleCreate = async () => {
    const tournament = {
      id: generateId(),
      ...info,
      defaultOversPerInnings: Number(info.defaultOversPerInnings),
      defaultBallsPerOver: Number(info.defaultBallsPerOver),
      teams,
      matches,
      createdAt: new Date().toISOString(),
    }
    const nextTournaments = [...state.tournaments, tournament]
    setCreateBusy(true)
    try {
      await saveTournamentsNow(nextTournaments)
      dispatch({ type: ACTIONS.CREATE_TOURNAMENT, payload: { tournament } })
    } catch {
      window.alert(
        'Could not save the tournament to the database. Start cricket-api, check MongoDB, and try again.',
      )
      return
    } finally {
      setCreateBusy(false)
    }
    navigate(`/tournaments/${tournament.id}`)
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">New Tournament</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Set up your tournament in 4 easy steps
        </p>
      </div>

      <Stepper steps={STEPS} currentStep={step} />

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">
          {STEPS[step]}
        </h2>

        {step === 0 && <StepTournamentInfo data={info} onChange={setInfo} />}
        {step === 1 && <StepTeams teams={teams} onChange={setTeams} />}
        {step === 2 && <StepPlayers teams={teams} onChange={setTeams} />}
        {step === 3 && (
          <StepMatches
            matches={matches}
            teams={teams}
            defaultOvers={info.defaultOversPerInnings}
            defaultBallsPerOver={info.defaultBallsPerOver}
            onChange={setMatches}
          />
        )}
      </div>

      <div className="flex justify-between">
        <Button
          variant="secondary"
          onClick={() => step === 0 ? navigate('/') : setStep(s => s - 1)}
        >
          {step === 0 ? 'Cancel' : 'Back'}
        </Button>
        <Button onClick={() => void handleNext()} disabled={!canNext() || transactionPending || createBusy}>
          {step === STEPS.length - 1 ? (createBusy ? 'Saving…' : 'Create Tournament') : 'Next'}
        </Button>
      </div>
    </div>
  )
}
