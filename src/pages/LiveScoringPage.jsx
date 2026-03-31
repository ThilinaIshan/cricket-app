import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { useCricketState, useCricketDispatch, ACTIONS } from '../context/CricketContext'
import {
  computeInningsSummary,
  currentOverBalls,
  computeBattingCard,
  computeBowlingCard,
  groupInningsBallsIntoOvers,
} from '../utils/scorecardCalculators'
import {
  generateId,
  DISMISSAL_TYPES,
  strikerNonStrikerAfterDismissal,
  endsAfterRunningRuns,
  rebuildBattingOrderAtCrease,
  getCaptainForTeam,
  formatPlayerNameWithCaptain,
  resolveLiveMainInningsKey,
} from '../utils/helpers'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import Select from '../components/ui/Select'

function ballLabel(ball) {
  if (ball.isWide) {
    const w = Number(ball.wideRunsToStriker) || 0
    return w > 0 ? `Wd+${w}` : 'Wd'
  }
  if (ball.isNoBall) {
    const n = Number(ball.noBallRunsToStriker) || 0
    return n > 0 ? `Nb+${n}` : 'Nb'
  }
  if (ball.isWicket && (Number(ball.runs) > 0) && !ball.isLegBye && !ball.isBye) {
    return `${ball.runs}+W`
  }
  if (ball.isWicket) return 'W'
  if (ball.isLegBye) return `LB${ball.legByeRuns > 0 ? ball.legByeRuns : ''}`
  if (ball.isBye) return `B${ball.byeRuns > 0 ? ball.byeRuns : ''}`
  if (ball.runs === 4) return '4'
  if (ball.runs === 6) return '6'
  return ball.runs === 0 ? '•' : String(ball.runs)
}

function ballColor(ball) {
  if (ball.isWicket) return 'bg-danger-500 text-white'
  if (ball.runs === 4 || ball.runs === 6) return 'bg-primary-500 text-white'
  if (ball.isWide || ball.isNoBall) return 'bg-warning-400 text-white'
  if (ball.runs === 0) return 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
  return 'bg-accent-500 text-white'
}

export default function LiveScoringPage() {
  const { tournamentId, matchId } = useParams()
  const navigate = useNavigate()
  const state = useCricketState()
  const dispatch = useCricketDispatch()

  const tournament = state?.tournaments?.find(t => t.id === tournamentId)
  const match = tournament?.matches?.find(m => m.id === matchId)

  const isSuperOver = match?.status === 'so_innings1' || match?.status === 'so_innings2'
  const soInningsKey = match?.status === 'so_innings2' ? 'second' : 'first'
  const mainInningsKey = resolveLiveMainInningsKey(match)
  const activeInningsKey = isSuperOver ? soInningsKey : mainInningsKey
  const innings = isSuperOver
    ? match?.superOver?.innings?.[activeInningsKey]
    : match?.innings?.[activeInningsKey]

  const oversPerSide = isSuperOver ? 1 : (match?.oversPerInnings ?? 0)

  // Modal states
  const [showWicket, setShowWicket] = useState(false)
  const [showExtras, setShowExtras] = useState(false)
  const [showBowlerSelect, setShowBowlerSelect] = useState(false)
  const [showLastWicketAllOutConfirm, setShowLastWicketAllOutConfirm] = useState(false)
  /** 'allOut' = final wicket, no incoming batsman | 'lastMan' = exactly one batsman left to come in */
  const [lastWicketContext, setLastWicketContext] = useState(null)
  /** If true with allOut flow, surviving batsman continues alone (informal) after this wicket */
  const [wantLastManChance, setWantLastManChance] = useState(false)
  const [winResult, setWinResult] = useState(null)

  const [extrasType, setExtrasType] = useState('wide')
  const [extrasRuns, setExtrasRuns] = useState(0)
  /** Wide/no-ball: credit "additional" runs (beyond the 1-run penalty) to striker's total */
  const [extrasCreditRunsToStriker, setExtrasCreditRunsToStriker] = useState(false)
  const [dismissalType, setDismissalType] = useState('bowled')
  /** Completed running runs before run-out (team + batsmen); ICC-style scoring. */
  const [runOutRunsCompleted, setRunOutRunsCompleted] = useState(0)
  const [fielderId, setFielderId] = useState('')
  const [dismissedId, setDismissedId] = useState('')
  const [newBatsmanId, setNewBatsmanId] = useState('')
  const [pendingBall, setPendingBall] = useState(null)
  const [newBowlerId, setNewBowlerId] = useState('')
  const [showEndsModal, setShowEndsModal] = useState(false)
  const [editStrikerId, setEditStrikerId] = useState('')
  const [editNonStrikerId, setEditNonStrikerId] = useState('')

  if (!match || !innings) return (
    <div className="text-center py-20">
      <p className="text-gray-500 dark:text-gray-400">No active innings.</p>
    </div>
  )

  const battingTeam = tournament.teams.find(t => t.id === innings.battingTeamId)
  const bowlingTeam = tournament.teams.find(t => t.id === innings.bowlingTeamId)
  const striker = battingTeam?.players.find(p => p.id === innings.currentStrikerId)
  const nonStriker = battingTeam?.players.find(p => p.id === innings.currentNonStrikerId)
  const bowler = bowlingTeam?.players.find(p => p.id === innings.currentBowlerId)
  const battingCaptain = getCaptainForTeam(battingTeam)
  const bowlingCaptain = getCaptainForTeam(bowlingTeam)

  const summary = computeInningsSummary(innings.balls, match.ballsPerOver)
  const overBalls = currentOverBalls(innings.balls, match.ballsPerOver)
  const battingCardRows = computeBattingCard(innings.balls, battingTeam?.players ?? [])
  const bowlingCardRows = computeBowlingCard(innings.balls, bowlingTeam?.players ?? [], match.ballsPerOver)
  const oversBallHistory = groupInningsBallsIntoOvers(innings.balls, match.ballsPerOver)

  const liveBatting = (player) => {
    if (!player) return null
    const row = battingCardRows.find((r) => r.playerId === player.id)
    if (row) return row
    return {
      playerId: player.id,
      playerName: player.name,
      runs: 0,
      balls: 0,
      strikeRate: 0,
      fours: 0,
      sixes: 0,
    }
  }
  const strikerStats = liveBatting(striker)
  const nonStrikerStats = liveBatting(nonStriker)
  const bowlerStats = bowler
    ? bowlingCardRows.find((r) => r.playerId === bowler.id) ?? {
        playerId: bowler.id,
        overs: '0',
        runsConceded: 0,
        wickets: 0,
        economy: '0.00',
      }
    : null

  const squadSize = battingTeam?.players.length ?? 11
  const lastManChanceActive = innings.lastManChanceActive === true
  const maxWicketsForInningsOver = lastManChanceActive ? squadSize : squadSize - 1

  const maxLegalBalls = oversPerSide * match.ballsPerOver
  const oversExhausted = summary.legalBalls >= maxLegalBalls
  const allOut = summary.wickets >= maxWicketsForInningsOver
  const inningsComplete = (oversExhausted || allOut) && !winResult

  // Chase target (main 2nd innings or super over 2nd)
  const firstInningsSummary = !isSuperOver && mainInningsKey === 'second' && match.innings?.first
    ? computeInningsSummary(match.innings.first.balls, match.ballsPerOver)
    : null
  const firstSuperOverSummary = isSuperOver && soInningsKey === 'second' && match.superOver?.innings?.first
    ? computeInningsSummary(match.superOver.innings.first.balls, match.ballsPerOver)
    : null
  const target = firstInningsSummary
    ? firstInningsSummary.totalRuns + 1
    : firstSuperOverSummary
      ? firstSuperOverSummary.totalRuns + 1
      : null
  const runsRequired = target !== null ? Math.max(0, target - summary.totalRuns) : null
  const ballsRemaining = maxLegalBalls - summary.legalBalls
  const requiredRunRate = (runsRequired && runsRequired > 0 && ballsRemaining > 0)
    ? (runsRequired / (ballsRemaining / match.ballsPerOver)).toFixed(2)
    : null

  const dismissedPlayers = innings.balls
    .filter(b => b.isWicket)
    .map(b => b.dismissedPlayerId)
  const availableBatsmen = battingTeam?.players.filter(
    p =>
      p.id !== innings.currentStrikerId &&
      p.id !== innings.currentNonStrikerId &&
      !dismissedPlayers.includes(p.id)
  ) ?? []

  const notOutBatsmen =
    battingTeam?.players.filter((p) => !dismissedPlayers.includes(p.id)) ?? []
  const lastManAlone = lastManChanceActive && !innings.currentNonStrikerId

  function openEndsModal() {
    setEditStrikerId(innings.currentStrikerId ?? '')
    setEditNonStrikerId(innings.currentNonStrikerId ?? '')
    setShowEndsModal(true)
  }

  function applyEndsChange() {
    if (!editStrikerId) return
    const setPlayersAction = isSuperOver ? ACTIONS.SET_SUPER_OVER_PLAYERS : ACTIONS.SET_CURRENT_PLAYERS
    const inningsKeyForPayload = isSuperOver ? soInningsKey : mainInningsKey

    if (lastManAlone) {
      dispatch({
        type: setPlayersAction,
        payload: {
          tournamentId,
          matchId,
          inningsKey: inningsKeyForPayload,
          strikerId: editStrikerId,
          clearNonStriker: true,
          battingOrder: rebuildBattingOrderAtCrease(innings.battingOrder, editStrikerId, null),
        },
      })
    } else {
      if (!editNonStrikerId || editStrikerId === editNonStrikerId) return
      const valid = notOutBatsmen.some((p) => p.id === editStrikerId)
        && notOutBatsmen.some((p) => p.id === editNonStrikerId)
      if (!valid) return
      dispatch({
        type: setPlayersAction,
        payload: {
          tournamentId,
          matchId,
          inningsKey: inningsKeyForPayload,
          strikerId: editStrikerId,
          nonStrikerId: editNonStrikerId,
          battingOrder: rebuildBattingOrderAtCrease(
            innings.battingOrder,
            editStrikerId,
            editNonStrikerId,
          ),
        },
      })
    }
    setShowEndsModal(false)
  }

  function isOverComplete(balls, ballsPerOver) {
    const legal = balls.filter(b => !b.isWide && !b.isNoBall).length
    return legal > 0 && legal % ballsPerOver === 0
  }

  /** Runs that swap striker/non-striker (odd = swap). Wd/Nb: mandatory 1 does not turn strike; extra runs (penalty total − 1) + off‑bat runs do. */
  function runsThatRotateStrike(b) {
    if (b.isWide) {
      return Math.max(0, (b.widePenalty ?? 1) - 1)
    }
    if (b.isNoBall) {
      return b.runs + Math.max(0, (b.noBallPenalty ?? 1) - 1)
    }
    if (b.isLegBye) return Number(b.legByeRuns) || 0
    if (b.isBye) return Number(b.byeRuns) || 0
    return b.runs
  }

  function commitBall(ball) {
    if (inningsComplete) return
    const legal = !ball.isWide && !ball.isNoBall
    const oddRuns = runsThatRotateStrike(ball) % 2 !== 0
    const hasNonStriker = Boolean(innings.currentNonStrikerId)
    let newStriker
    let newNonStriker
    if (hasNonStriker) {
      newStriker = oddRuns ? innings.currentNonStrikerId : innings.currentStrikerId
      newNonStriker = oddRuns ? innings.currentStrikerId : innings.currentNonStrikerId
    } else {
      // Last man batting alone — informal: same striker keeps facing
      newStriker = innings.currentStrikerId
      newNonStriker = null
    }
    const newBalls = [...innings.balls, ball]
    const overDone = legal && isOverComplete(newBalls, match.ballsPerOver)

    let newBattingOrder = innings.battingOrder
    if (ball.isWicket && ball.dismissedPlayerId) {
      newBattingOrder = [...innings.battingOrder]
    }

    // --- Win logic (main 2nd innings or super over 2nd) ---
    let result = null
    let chaseComplete = false
    if (!isSuperOver && mainInningsKey === 'second' && match.innings.first) {
      const newSummary = computeInningsSummary(newBalls, match.ballsPerOver)
      const firstSummary = computeInningsSummary(match.innings.first.balls, match.ballsPerOver)
      const chaseTarget = firstSummary.totalRuns + 1

      if (newSummary.totalRuns >= chaseTarget) {
        chaseComplete = true
        const wicketsInHand = Math.max(
          0,
          (battingTeam?.players.length ?? 11) - 1 - newSummary.wickets
        )
        result = {
          type: 'win',
          winnerId: innings.battingTeamId,
          winnerName: battingTeam?.name,
          margin: wicketsInHand,
          marginType: 'wickets',
          description: `${battingTeam?.name} won by ${wicketsInHand} wicket${wicketsInHand !== 1 ? 's' : ''}`,
        }
      }
    } else if (isSuperOver && soInningsKey === 'second' && match.superOver?.innings?.first) {
      const newSummary = computeInningsSummary(newBalls, match.ballsPerOver)
      const firstSo = computeInningsSummary(match.superOver.innings.first.balls, match.ballsPerOver)
      const chaseTarget = firstSo.totalRuns + 1
      if (newSummary.totalRuns >= chaseTarget) {
        chaseComplete = true
        const wicketsInHand = Math.max(
          0,
          (battingTeam?.players.length ?? 11) - 1 - newSummary.wickets
        )
        result = {
          type: 'win',
          winnerId: innings.battingTeamId,
          winnerName: battingTeam?.name,
          margin: wicketsInHand,
          marginType: 'wickets',
          description: `${battingTeam?.name} won (super over) by ${wicketsInHand} wicket${wicketsInHand !== 1 ? 's' : ''}`,
        }
      }
    }

    // Wicket: ends after the ball are fixed in handleWicketConfirm (includes new batsman + over swap).
    const strikeAfterOver = ball.isWicket
      ? { s: newStriker, ns: newNonStriker }
      : hasNonStriker
        ? { s: overDone ? newNonStriker : newStriker, ns: overDone ? newStriker : newNonStriker }
        : { s: innings.currentStrikerId, ns: null }

    if (isSuperOver) {
      dispatch({
        type: ACTIONS.ADD_SUPER_OVER_BALL,
        payload: {
          tournamentId,
          matchId,
          inningsKey: soInningsKey,
          ball,
          newStrikerId: strikeAfterOver.s,
          newNonStrikerId: strikeAfterOver.ns,
          newBattingOrder,
        },
      })
    } else {
      dispatch({
        type: ACTIONS.ADD_BALL,
        payload: {
          tournamentId,
          matchId,
          inningsKey: mainInningsKey,
          ball,
          newStrikerId: strikeAfterOver.s,
          newNonStrikerId: strikeAfterOver.ns,
          newBattingOrder,
        },
      })
    }

    if (chaseComplete && result) {
      if (isSuperOver) {
        dispatch({ type: ACTIONS.END_SUPER_OVER_INNINGS, payload: { tournamentId, matchId, inningsKey: soInningsKey } })
      } else {
        dispatch({ type: ACTIONS.END_INNINGS, payload: { tournamentId, matchId, inningsKey: mainInningsKey } })
      }
      dispatch({ type: ACTIONS.COMPLETE_MATCH, payload: { tournamentId, matchId, result } })
      setWinResult(result)
    } else if (overDone && !isSuperOver) {
      setShowBowlerSelect(true)
    }
  }

  function handleDelivery(type, runs = 0) {
    const baseBall = {
      id: generateId(),
      overNumber: Math.floor(innings.balls.filter(b => !b.isWide && !b.isNoBall).length / match.ballsPerOver) + 1,
      ballNumberInOver: (innings.balls.filter(b => !b.isWide && !b.isNoBall).length % match.ballsPerOver) + 1,
      strikerId: innings.currentStrikerId,
      nonStrikerId: innings.currentNonStrikerId,
      bowlerId: innings.currentBowlerId,
      runs: 0,
      isWide: false, widePenalty: 1, wideRunsToStriker: 0,
      isNoBall: false, noBallPenalty: 1, noBallRunsToStriker: 0,
      isLegBye: false, legByeRuns: 0,
      isBye: false, byeRuns: 0,
      isWicket: false, dismissalType: null, dismissedPlayerId: null, fielderName: '', fielderId: undefined,
      timestamp: new Date().toISOString(),
    }

    if (type === 'runs') { commitBall({ ...baseBall, runs }); return }
    if (type === 'wide' || type === 'noball') {
      setExtrasType(type)
      setExtrasRuns(0)
      setExtrasCreditRunsToStriker(false)
      setPendingBall(baseBall)
      setShowExtras(true)
      return
    }
    if (type === 'legbye' || type === 'bye') {
      setExtrasType(type)
      setExtrasRuns(1)
      setPendingBall(baseBall)
      setShowExtras(true)
      return
    }
    if (type === 'wicket') {
      setDismissalType('bowled')
      setRunOutRunsCompleted(0)
      setFielderId('')
      setDismissedId(innings.currentStrikerId)

      if (availableBatsmen.length === 0) {
        setPendingBall(baseBall)
        setNewBatsmanId('')
        setLastWicketContext('allOut')
        setShowLastWicketAllOutConfirm(true)
        return
      }

      setPendingBall(baseBall)
      setNewBatsmanId(availableBatsmen[0]?.id ?? '')
      setLastWicketContext(availableBatsmen.length === 1 ? 'lastMan' : null)
      setShowWicket(true)
    }
  }

  function cancelLastWicketFlow() {
    setShowLastWicketAllOutConfirm(false)
    setShowWicket(false)
    setPendingBall(null)
    setLastWicketContext(null)
    setNewBatsmanId('')
    setWantLastManChance(false)
    setRunOutRunsCompleted(0)
  }

  function continueLastWicketAllOutToDetails() {
    setShowLastWicketAllOutConfirm(false)
    setShowWicket(true)
  }

  function handleExtrasConfirm() {
    if (!pendingBall) return
    let ball = { ...pendingBall }
    const extra = Math.max(0, Number(extrasRuns) || 0)
    const creditExtra =
      (extrasType === 'wide' || extrasType === 'noball') &&
      extrasCreditRunsToStriker &&
      extra > 0
        ? extra
        : 0
    if (extrasType === 'wide') {
      ball = {
        ...ball,
        isWide: true,
        widePenalty: 1 + extra,
        wideRunsToStriker: creditExtra,
        noBallRunsToStriker: 0,
      }
    }
    if (extrasType === 'noball') {
      ball = {
        ...ball,
        isNoBall: true,
        noBallPenalty: 1 + extra,
        noBallRunsToStriker: creditExtra,
        wideRunsToStriker: 0,
      }
    }
    if (extrasType === 'legbye') ball = { ...ball, isLegBye: true, legByeRuns: Number(extrasRuns) }
    if (extrasType === 'bye') ball = { ...ball, isBye: true, byeRuns: Number(extrasRuns) }
    commitBall(ball)
    setShowExtras(false)
    setPendingBall(null)
    setExtrasCreditRunsToStriker(false)
  }

  function handleWicketConfirm() {
    if (!pendingBall) return
    if (lastWicketContext === 'lastMan' && !newBatsmanId) return

    const fielder = bowlingTeam?.players.find(p => p.id === fielderId)
    const completedRuns = dismissalType === 'run_out'
      ? Math.max(0, Math.min(6, Number(runOutRunsCompleted) || 0))
      : 0
    const ball = {
      ...pendingBall,
      runs: completedRuns,
      isWicket: true,
      dismissalType,
      dismissedPlayerId: dismissedId,
      fielderName: fielder?.name ?? '',
      fielderId: ['caught', 'run_out', 'stumped'].includes(dismissalType) && fielderId ? fielderId : undefined,
    }
    commitBall(ball)
    setShowWicket(false)

    const setPlayersAction = isSuperOver ? ACTIONS.SET_SUPER_OVER_PLAYERS : ACTIONS.SET_CURRENT_PLAYERS
    const inningsKeyForPayload = isSuperOver ? soInningsKey : mainInningsKey

    if (newBatsmanId) {
      const legal = !ball.isWide && !ball.isNoBall
      const newBalls = [...innings.balls, ball]
      const overDone = legal && isOverComplete(newBalls, match.ballsPerOver)
      let pair = strikerNonStrikerAfterDismissal(
        innings.currentStrikerId,
        innings.currentNonStrikerId,
        completedRuns,
        dismissedId,
        newBatsmanId,
        Boolean(innings.currentNonStrikerId),
      )
      if (overDone && pair.nonStrikerId) {
        pair = { strikerId: pair.nonStrikerId, nonStrikerId: pair.strikerId }
      }
      dispatch({
        type: setPlayersAction,
        payload: {
          tournamentId,
          matchId,
          inningsKey: inningsKeyForPayload,
          strikerId: pair.strikerId,
          nonStrikerId: pair.nonStrikerId,
        },
      })
    } else if (lastWicketContext === 'allOut') {
      let survivingId = null
      if (innings.currentNonStrikerId) {
        const { strikerAfter, nonStrikerAfter } = endsAfterRunningRuns(
          innings.currentStrikerId,
          innings.currentNonStrikerId,
          completedRuns,
          true,
        )
        if (dismissedId === strikerAfter) survivingId = nonStrikerAfter
        else if (dismissedId === nonStrikerAfter) survivingId = strikerAfter
        else {
          survivingId = dismissedId === innings.currentStrikerId
            ? innings.currentNonStrikerId
            : innings.currentStrikerId
        }
      }
      if (survivingId != null) {
        if (wantLastManChance) {
          dispatch({
            type: setPlayersAction,
            payload: {
              tournamentId,
              matchId,
              inningsKey: inningsKeyForPayload,
              strikerId: survivingId,
              clearNonStriker: true,
              lastManChanceActive: true,
            },
          })
        } else {
          dispatch({
            type: setPlayersAction,
            payload: {
              tournamentId,
              matchId,
              inningsKey: inningsKeyForPayload,
              strikerId: survivingId,
              nonStrikerId: survivingId,
              lastManChanceActive: false,
            },
          })
        }
      } else {
        dispatch({
          type: setPlayersAction,
          payload: {
            tournamentId,
            matchId,
            inningsKey: inningsKeyForPayload,
            strikerId: dismissedId,
            nonStrikerId: dismissedId,
            lastManChanceActive: false,
          },
        })
      }
    }

    setPendingBall(null)
    setLastWicketContext(null)
    setWantLastManChance(false)
    setRunOutRunsCompleted(0)
  }

  function handleUndo() {
    const balls = innings.balls
    if (balls.length === 0) return
    const prev = balls[balls.length - 1]
    if (isSuperOver) {
      dispatch({
        type: ACTIONS.UNDO_SUPER_OVER_BALL,
        payload: {
          tournamentId, matchId, inningsKey: soInningsKey,
          prevStrikerId: prev.strikerId,
          prevNonStrikerId: prev.nonStrikerId,
          prevBowlerId: prev.bowlerId,
        },
      })
    } else {
      dispatch({
        type: ACTIONS.UNDO_LAST_BALL,
        payload: {
          tournamentId, matchId, inningsKey: mainInningsKey,
          prevStrikerId: prev.strikerId,
          prevNonStrikerId: prev.nonStrikerId,
          prevBowlerId: prev.bowlerId,
        },
      })
    }
  }

  function handleBowlerConfirm() {
    if (!newBowlerId) return
    dispatch({
      type: isSuperOver ? ACTIONS.SET_SUPER_OVER_PLAYERS : ACTIONS.SET_CURRENT_PLAYERS,
      payload: {
        tournamentId,
        matchId,
        inningsKey: isSuperOver ? soInningsKey : mainInningsKey,
        bowlerId: newBowlerId,
      },
    })
    setShowBowlerSelect(false)
    setNewBowlerId('')
  }

  const deliveryBtns = [
    { label: '•', sub: 'Dot', type: 'runs', runs: 0, cls: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600' },
    { label: '1', sub: 'Single', type: 'runs', runs: 1, cls: 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-white hover:bg-gray-50' },
    { label: '2', sub: 'Two', type: 'runs', runs: 2, cls: 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-white hover:bg-gray-50' },
    { label: '3', sub: 'Three', type: 'runs', runs: 3, cls: 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-white hover:bg-gray-50' },
    { label: '5', sub: 'Five', type: 'runs', runs: 5, cls: 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-white hover:bg-gray-50' },
    { label: '4', sub: 'Four', type: 'runs', runs: 4, cls: 'bg-primary-50 dark:bg-primary-900/30 border border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300 hover:bg-primary-100' },
    { label: '6', sub: 'Six', type: 'runs', runs: 6, cls: 'bg-primary-600 text-white hover:bg-primary-700' },
    { label: 'Wd', sub: 'Wide', type: 'wide', cls: 'bg-warning-50 dark:bg-warning-900/20 border border-warning-300 dark:border-warning-700 text-warning-700 dark:text-warning-400 hover:bg-warning-100' },
    { label: 'Nb', sub: 'No Ball', type: 'noball', cls: 'bg-warning-50 dark:bg-warning-900/20 border border-warning-300 dark:border-warning-700 text-warning-700 dark:text-warning-400 hover:bg-warning-100' },
    { label: 'LB', sub: 'Leg Bye', type: 'legbye', cls: 'bg-purple-50 dark:bg-purple-900/20 border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-100' },
    { label: 'By', sub: 'Bye', type: 'bye', cls: 'bg-purple-50 dark:bg-purple-900/20 border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-100' },
    { label: 'W', sub: 'Wicket', type: 'wicket', cls: 'bg-danger-500 text-white hover:bg-danger-600' },
  ]

  return (
    <div className="max-w-2xl mx-auto space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-gray-400 truncate">{match.name}</p>
          <h1 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white mt-0.5 truncate">
            {isSuperOver
              ? (soInningsKey === 'first' ? 'Super over (1/2)' : 'Super over (2/2)')
              : `${mainInningsKey === 'first' ? '1st' : '2nd'} Innings`}: {battingTeam?.name} batting
          </h1>
          {(battingCaptain || bowlingCaptain) && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {battingCaptain && <span>Capt. {battingCaptain.name} ({battingTeam?.name})</span>}
              {battingCaptain && bowlingCaptain && <span className="mx-1">·</span>}
              {bowlingCaptain && <span>Capt. {bowlingCaptain.name} ({bowlingTeam?.name})</span>}
            </p>
          )}
        </div>
        <Link to={`/tournaments/${tournamentId}/matches/${matchId}/scorecard`} className="shrink-0">
          <Button size="sm" variant="secondary">Scorecard</Button>
        </Link>
      </div>

      {/* Win result banner */}
      {winResult && (
        <div className="rounded-xl overflow-hidden border-2 border-accent-400 dark:border-accent-500">
          <div className="bg-accent-500 dark:bg-accent-600 px-5 py-4 text-white text-center">
            <div className="text-2xl font-bold mb-1">
              {winResult.type === 'tie' ? 'Match Tied!' : `${winResult.winnerName} Won!`}
            </div>
            <div className="text-accent-100 text-sm">{winResult.description}</div>
          </div>
          <div className="bg-accent-50 dark:bg-accent-900/20 px-5 py-3 flex gap-3 justify-center">
            <Link to={`/tournaments/${tournamentId}/matches/${matchId}/scorecard`}>
              <Button size="sm">View Full Scorecard</Button>
            </Link>
            <Link to={`/tournaments/${tournamentId}`}>
              <Button size="sm" variant="secondary">Back to Tournament</Button>
            </Link>
          </div>
        </div>
      )}

      {/* Score display */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 dark:from-primary-800 dark:to-primary-900 rounded-xl p-5 text-white">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-4xl font-bold">{summary.totalRuns}/{summary.wickets}</div>
            <div className="text-primary-200 text-sm mt-1">Overs: {summary.oversString} / {oversPerSide}</div>
          </div>
          <div className="text-right">
            <div className="text-primary-200 text-xs">Run Rate</div>
            <div className="text-xl font-semibold">{summary.runRate}</div>
          </div>
        </div>

        {/* 2nd innings target info */}
        {target !== null && !winResult && (
          <div className="mt-3 pt-3 border-t border-primary-500/50 grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-primary-200 text-xs">{isSuperOver ? 'SO target' : 'Target'}</div>
              <div className="text-white font-bold text-lg">{target}</div>
            </div>
            <div>
              <div className="text-primary-200 text-xs">Need</div>
              <div className={`font-bold text-lg ${runsRequired === 0 ? 'text-accent-300' : 'text-white'}`}>
                {runsRequired} off {ballsRemaining}b
              </div>
            </div>
            <div>
              <div className="text-primary-200 text-xs">Req. RR</div>
              <div className="text-white font-bold text-lg">{requiredRunRate ?? '—'}</div>
            </div>
          </div>
        )}

        {/* Current over balls */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-primary-300 text-xs mr-1">This over:</span>
          {overBalls.map((b, i) => (
            <span key={i} className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${ballColor(b)}`}>
              {ballLabel(b)}
            </span>
          ))}
          {overBalls.length === 0 && <span className="text-primary-300 text-xs">No balls yet</span>}
        </div>
      </div>

      {lastManChanceActive && !inningsComplete && (
        <div className="rounded-lg border border-accent-300 dark:border-accent-600 bg-accent-50 dark:bg-accent-900/25 px-3 py-2 text-sm text-accent-900 dark:text-accent-100">
          <span className="font-semibold">Last man chance</span>
          <span className="text-accent-800 dark:text-accent-200"> — informal rule: one batsman faces alone. Innings ends when they are dismissed ({summary.wickets}/{maxWicketsForInningsOver} wickets).</span>
        </div>
      )}

      {/* Current players */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-2 sm:p-3">
          <p className="text-xs text-gray-400 mb-0.5">Striker *</p>
          <p className="text-xs sm:text-sm font-semibold text-gray-900 dark:text-white break-words leading-tight">
            {striker ? formatPlayerNameWithCaptain(striker.name, striker.id, battingTeam) : '—'}
          </p>
          {strikerStats && (
            <p className="mt-1.5 text-[11px] sm:text-xs text-gray-600 dark:text-gray-300 tabular-nums">
              <span className="font-semibold text-gray-900 dark:text-white">{strikerStats.runs}</span>
              <span className="text-gray-400"> ({strikerStats.balls})</span>
              {(strikerStats.fours > 0 || strikerStats.sixes > 0) && (
                <span className="text-gray-500 dark:text-gray-400"> · {strikerStats.fours}×4 {strikerStats.sixes}×6</span>
              )}
              <span className="text-gray-500 dark:text-gray-400"> · SR {strikerStats.strikeRate}</span>
            </p>
          )}
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-2 sm:p-3">
          <p className="text-xs text-gray-400 mb-0.5">Non-Striker</p>
          {lastManChanceActive && !innings.currentNonStrikerId ? (
            <p className="text-xs sm:text-sm font-medium text-accent-700 dark:text-accent-300 italic">Batting alone</p>
          ) : (
            <>
              <p className="text-xs sm:text-sm font-semibold text-gray-900 dark:text-white break-words leading-tight">
                {nonStriker ? formatPlayerNameWithCaptain(nonStriker.name, nonStriker.id, battingTeam) : '—'}
              </p>
              {nonStrikerStats && nonStriker && (
                <p className="mt-1.5 text-[11px] sm:text-xs text-gray-600 dark:text-gray-300 tabular-nums">
                  <span className="font-semibold text-gray-900 dark:text-white">{nonStrikerStats.runs}</span>
                  <span className="text-gray-400"> ({nonStrikerStats.balls})</span>
                  {(nonStrikerStats.fours > 0 || nonStrikerStats.sixes > 0) && (
                    <span className="text-gray-500 dark:text-gray-400"> · {nonStrikerStats.fours}×4 {nonStrikerStats.sixes}×6</span>
                  )}
                  <span className="text-gray-500 dark:text-gray-400"> · SR {nonStrikerStats.strikeRate}</span>
                </p>
              )}
            </>
          )}
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-2 sm:p-3">
          <p className="text-xs text-gray-400 mb-0.5">Bowler</p>
          <p className="text-xs sm:text-sm font-semibold text-gray-900 dark:text-white break-words leading-tight">
            {bowler ? formatPlayerNameWithCaptain(bowler.name, bowler.id, bowlingTeam) : '—'}
          </p>
          {bowlerStats && (
            <p className="mt-1.5 text-[11px] sm:text-xs text-gray-600 dark:text-gray-300 tabular-nums">
              <span className="font-semibold text-gray-900 dark:text-white">{bowlerStats.overs}</span>
              <span className="text-gray-400"> ov</span>
              <span className="text-gray-500 dark:text-gray-400"> · {bowlerStats.runsConceded}-{bowlerStats.wickets}</span>
              <span className="text-gray-500 dark:text-gray-400"> · ER {bowlerStats.economy}</span>
            </p>
          )}
        </div>
      </div>

      {/* Full innings: ball-by-ball by over (horizontal scroll) */}
      {oversBallHistory.length > 0 && (
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 p-2 sm:p-3">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">This innings — by ball</p>
          <div className="overflow-x-auto pb-1 -mx-0.5 px-0.5">
            <div className="flex flex-nowrap gap-2 sm:gap-3 min-w-0">
              {oversBallHistory.map(({ overNumber, balls: overBallsList }) => (
                <div
                  key={overNumber}
                  className="flex-shrink-0 rounded-md border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-900/40 px-2 py-1.5 min-w-[4.5rem] sm:min-w-[5rem]"
                >
                  <div className="text-[10px] sm:text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5">
                    Over {overNumber}
                  </div>
                  <div className="flex flex-wrap gap-1 max-w-[200px] sm:max-w-[220px]">
                    {overBallsList.map((b, bi) => (
                      <span
                        key={b.id ?? `${overNumber}-${bi}`}
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-bold shrink-0 ${ballColor(b)}`}
                        title={ballLabel(b)}
                      >
                        {ballLabel(b)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!inningsComplete && !winResult && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={openEndsModal}>
            Change striker / ends
          </Button>
        </div>
      )}

      {/* Innings complete banner */}
      {inningsComplete && !winResult && (
        <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-accent-50 dark:bg-accent-900/20 border border-accent-200 dark:border-accent-700">
          <div>
            <p className="text-sm font-semibold text-accent-800 dark:text-accent-200">
              {allOut && !oversExhausted
                ? 'All Out!'
                : `All ${match.oversPerInnings} overs complete`
              }
            </p>
            <p className="text-xs text-accent-600 dark:text-accent-400">
              {isSuperOver
                ? (soInningsKey === 'first'
                    ? 'End the super over, then start the 2nd super over from the match page.'
                    : 'End to finish the match (win, loss, or tie).')
                : mainInningsKey === 'first'
                  ? 'End the innings to set up the 2nd innings.'
                  : 'End the innings to finish the match or start a super over if scores are level.'
              }
            </p>
          </div>
          <Button
            size="sm"
            variant="accent"
            onClick={() => {
              let matchResult = null
              if (isSuperOver) {
                dispatch({ type: ACTIONS.END_SUPER_OVER_INNINGS, payload: { tournamentId, matchId, inningsKey: soInningsKey } })
                if (soInningsKey === 'first') {
                  navigate(`/tournaments/${tournamentId}/matches/${matchId}`)
                  return
                }
                const soFirst = match.superOver?.innings?.first
                if (soFirst) {
                  const so1 = computeInningsSummary(soFirst.balls, match.ballsPerOver)
                  const so2 = summary
                  if (so2.totalRuns > so1.totalRuns) {
                    const wicketsInHand = Math.max(0, (battingTeam?.players.length ?? 11) - 1 - so2.wickets)
                    matchResult = {
                      type: 'win',
                      winnerId: innings.battingTeamId,
                      winnerName: battingTeam?.name,
                      margin: wicketsInHand,
                      marginType: 'wickets',
                      description: `${battingTeam?.name} won (super over) by ${wicketsInHand} wicket${wicketsInHand !== 1 ? 's' : ''}`,
                    }
                  } else if (so2.totalRuns < so1.totalRuns) {
                    const bowlingTeamName = tournament?.teams.find(t => t.id === innings.bowlingTeamId)?.name
                    const diff = so1.totalRuns - so2.totalRuns
                    matchResult = {
                      type: 'win',
                      winnerId: innings.bowlingTeamId,
                      winnerName: bowlingTeamName,
                      margin: diff,
                      marginType: 'runs',
                      description: `${bowlingTeamName} won (super over) by ${diff} run${diff !== 1 ? 's' : ''}`,
                    }
                  } else {
                    matchResult = {
                      type: 'tie',
                      description: 'Tied after super over — play again or record as tie.',
                    }
                  }
                }
                dispatch({ type: ACTIONS.COMPLETE_MATCH, payload: { tournamentId, matchId, result: matchResult } })
                if (matchResult) setWinResult(matchResult)
                return
              }

              if (mainInningsKey === 'second' && match.innings.first) {
                const firstSummary = computeInningsSummary(match.innings.first.balls, match.ballsPerOver)
                const diff = firstSummary.totalRuns - summary.totalRuns
                if (diff === 0) {
                  dispatch({ type: ACTIONS.END_INNINGS, payload: { tournamentId, matchId, inningsKey: mainInningsKey } })
                  dispatch({ type: ACTIONS.BEGIN_SUPER_OVER, payload: { tournamentId, matchId } })
                  navigate(`/tournaments/${tournamentId}/matches/${matchId}`)
                  return
                }
                const bowlingTeamName = tournament?.teams.find(t => t.id === innings.bowlingTeamId)?.name
                matchResult = {
                  type: 'win',
                  winnerId: innings.bowlingTeamId,
                  winnerName: bowlingTeamName,
                  margin: diff,
                  marginType: 'runs',
                  description: `${bowlingTeamName} won by ${diff} run${diff !== 1 ? 's' : ''}`,
                }
              }
              dispatch({ type: ACTIONS.END_INNINGS, payload: { tournamentId, matchId, inningsKey: mainInningsKey } })
              if (mainInningsKey === 'second') {
                dispatch({ type: ACTIONS.COMPLETE_MATCH, payload: { tournamentId, matchId, result: matchResult } })
              }
              if (matchResult) {
                setWinResult(matchResult)
              } else {
                navigate(`/tournaments/${tournamentId}/matches/${matchId}`)
              }
            }}
          >
            End Innings
          </Button>
        </div>
      )}

      {/* Delivery buttons */}
      <div className={`grid grid-cols-4 gap-1.5 sm:gap-2 ${inningsComplete ? 'opacity-40 pointer-events-none select-none' : ''}`}>
        {deliveryBtns.map(({ label, sub, type, runs, cls }, idx) => (
          <button
            key={`${type}-${runs ?? label}-${idx}`}
            onClick={() => handleDelivery(type, runs)}
            className={`rounded-xl p-2.5 sm:p-3 flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm ${cls}`}
          >
            <span className="text-lg sm:text-xl font-bold leading-none">{label}</span>
            <span className="text-xs mt-0.5 sm:mt-1 opacity-70">{sub}</span>
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={handleUndo} disabled={innings.balls.length === 0 || inningsComplete}>
          ↩ Undo Last Ball
        </Button>
        {!inningsComplete && !winResult && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (isSuperOver) {
                dispatch({ type: ACTIONS.END_SUPER_OVER_INNINGS, payload: { tournamentId, matchId, inningsKey: soInningsKey } })
                if (soInningsKey === 'first') {
                  navigate(`/tournaments/${tournamentId}/matches/${matchId}`)
                  return
                }
                let matchResult = null
                const soFirst = match.superOver?.innings?.first
                if (soFirst) {
                  const so1 = computeInningsSummary(soFirst.balls, match.ballsPerOver)
                  const so2 = summary
                  if (so2.totalRuns > so1.totalRuns) {
                    const wicketsInHand = Math.max(0, (battingTeam?.players.length ?? 11) - 1 - so2.wickets)
                    matchResult = {
                      type: 'win',
                      winnerId: innings.battingTeamId,
                      winnerName: battingTeam?.name,
                      margin: wicketsInHand,
                      marginType: 'wickets',
                      description: `${battingTeam?.name} won (super over) by ${wicketsInHand} wicket${wicketsInHand !== 1 ? 's' : ''}`,
                    }
                  } else if (so2.totalRuns < so1.totalRuns) {
                    const bowlingTeamName = tournament?.teams.find(t => t.id === innings.bowlingTeamId)?.name
                    const diff = so1.totalRuns - so2.totalRuns
                    matchResult = {
                      type: 'win',
                      winnerId: innings.bowlingTeamId,
                      winnerName: bowlingTeamName,
                      margin: diff,
                      marginType: 'runs',
                      description: `${bowlingTeamName} won (super over) by ${diff} run${diff !== 1 ? 's' : ''}`,
                    }
                  } else {
                    matchResult = {
                      type: 'tie',
                      description: 'Tied after super over — play again or record as tie.',
                    }
                  }
                }
                dispatch({ type: ACTIONS.COMPLETE_MATCH, payload: { tournamentId, matchId, result: matchResult } })
                if (matchResult) setWinResult(matchResult)
                navigate(`/tournaments/${tournamentId}/matches/${matchId}`)
                return
              }
              dispatch({ type: ACTIONS.END_INNINGS, payload: { tournamentId, matchId, inningsKey: mainInningsKey } })
              if (mainInningsKey === 'second') {
                let matchResult = null
                if (match.innings.first) {
                  const firstSummary = computeInningsSummary(match.innings.first.balls, match.ballsPerOver)
                  const diff = firstSummary.totalRuns - summary.totalRuns
                  if (diff === 0) {
                    dispatch({ type: ACTIONS.BEGIN_SUPER_OVER, payload: { tournamentId, matchId } })
                    navigate(`/tournaments/${tournamentId}/matches/${matchId}`)
                    return
                  }
                  if (diff > 0) {
                    const bowlingTeamName = tournament?.teams.find(t => t.id === innings.bowlingTeamId)?.name
                    matchResult = {
                      type: 'win', winnerId: innings.bowlingTeamId, winnerName: bowlingTeamName,
                      margin: diff, marginType: 'runs',
                      description: `${bowlingTeamName} won by ${diff} run${diff !== 1 ? 's' : ''}`,
                    }
                  }
                }
                dispatch({ type: ACTIONS.COMPLETE_MATCH, payload: { tournamentId, matchId, result: matchResult } })
                if (matchResult) setWinResult(matchResult)
              }
              navigate(`/tournaments/${tournamentId}/matches/${matchId}`)
            }}
          >
            End Innings Early
          </Button>
        )}
      </div>

      <Modal
        isOpen={showEndsModal}
        onClose={() => setShowEndsModal(false)}
        title="Striker & non-striker"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Correct who is on strike and who is at the non-striker&apos;s end. New deliveries record the selected striker; batting order is updated so future wickets and replacements stay consistent.
          </p>
          {lastManAlone ? (
            <Select
              label="Batsman on strike"
              value={editStrikerId}
              onChange={e => setEditStrikerId(e.target.value)}
            >
              {notOutBatsmen.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (editStrikerId && editNonStrikerId) {
                      const t = editStrikerId
                      setEditStrikerId(editNonStrikerId)
                      setEditNonStrikerId(t)
                    }
                  }}
                  disabled={!editStrikerId || !editNonStrikerId}
                >
                  Swap ends
                </Button>
              </div>
              <Select
                label="Striker (on strike)"
                value={editStrikerId}
                onChange={e => {
                  const v = e.target.value
                  setEditStrikerId(v)
                  if (editNonStrikerId === v) {
                    const other = notOutBatsmen.find((p) => p.id !== v)
                    if (other) setEditNonStrikerId(other.id)
                  }
                }}
              >
                {notOutBatsmen.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
              <Select
                label="Non-striker"
                value={editNonStrikerId}
                onChange={e => {
                  const v = e.target.value
                  setEditNonStrikerId(v)
                  if (editStrikerId === v) {
                    const other = notOutBatsmen.find((p) => p.id !== v)
                    if (other) setEditStrikerId(other.id)
                  }
                }}
              >
                {notOutBatsmen.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
            </>
          )}
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="secondary" onClick={() => setShowEndsModal(false)} className="flex-1">
              Cancel
            </Button>
            <Button
              type="button"
              onClick={applyEndsChange}
              disabled={
                !editStrikerId
                || (!lastManAlone && (!editNonStrikerId || editStrikerId === editNonStrikerId))
              }
              className="flex-1"
            >
              Apply
            </Button>
          </div>
        </div>
      </Modal>

      {/* Last wicket (all out) — confirm before dismissal details */}
      <Modal
        isOpen={showLastWicketAllOutConfirm}
        onClose={cancelLastWicketFlow}
        title="Last wicket — all out"
        size="md"
      >
        <div className="space-y-4">
          {!wantLastManChance ? (
            <p className="text-sm text-gray-600 dark:text-gray-300">
              There is no next batsman in the lineup. This dismissal will be the{' '}
              <span className="font-semibold text-gray-900 dark:text-white">final wicket</span>
              — the innings will end as <span className="font-semibold">all out</span> once you confirm the dismissal details.
            </p>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-300">
              <span className="font-semibold text-gray-900 dark:text-white">Last man chance</span>{' '}
              is on: the surviving batsman will continue <span className="font-semibold">alone</span> (informal / local rules).
              The innings will only end when that batsman is dismissed — then confirm the dismissal as usual.
            </p>
          )}
          <label className="flex items-start gap-3 cursor-pointer rounded-lg border border-gray-200 dark:border-gray-600 p-3 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
            <input
              type="checkbox"
              checked={wantLastManChance}
              onChange={e => setWantLastManChance(e.target.checked)}
              className="mt-0.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="text-sm text-gray-700 dark:text-gray-200">
              <span className="font-semibold text-gray-900 dark:text-white">Last man chance</span>
              — let the not-out batsman keep batting alone (no partner). Next wicket after that ends the innings.
            </span>
          </label>
          <div className="flex gap-3 pt-1">
            <Button variant="secondary" onClick={cancelLastWicketFlow} className="flex-1">Cancel</Button>
            <Button onClick={continueLastWicketAllOutToDetails} className="flex-1">Continue</Button>
          </div>
        </div>
      </Modal>

      {/* Wicket modal */}
      <Modal
        isOpen={showWicket}
        onClose={() => {
          setShowWicket(false)
          setPendingBall(null)
          setLastWicketContext(null)
          setNewBatsmanId('')
          setWantLastManChance(false)
          setRunOutRunsCompleted(0)
        }}
        title={
          lastWicketContext === 'allOut'
            ? (wantLastManChance ? 'Last wicket — last man chance' : 'Last wicket (all out)')
            : lastWicketContext === 'lastMan'
              ? 'Wicket — last man'
              : 'Wicket!'
        }
        size="md"
      >
        <div className="space-y-3">
          {lastWicketContext === 'allOut' && !wantLastManChance && (
            <div className="rounded-lg border border-danger-200 dark:border-danger-800 bg-danger-50 dark:bg-danger-900/20 px-3 py-2.5 text-sm text-danger-900 dark:text-danger-100">
              <p className="font-semibold">Final wicket</p>
              <p className="mt-1 text-danger-800/90 dark:text-danger-200/90">
                No incoming batsman. After you confirm, scoring will stop — end the innings when prompted.
              </p>
            </div>
          )}
          {lastWicketContext === 'allOut' && wantLastManChance && (
            <div className="rounded-lg border border-accent-200 dark:border-accent-700 bg-accent-50 dark:bg-accent-900/20 px-3 py-2.5 text-sm">
              <p className="font-semibold text-accent-800 dark:text-accent-200">Last man chance</p>
              <p className="mt-1 text-accent-700 dark:text-accent-300">
                The surviving batsman will bat alone. You can keep scoring until they are out ({squadSize} dismissals ends the innings).
              </p>
            </div>
          )}
          {lastWicketContext === 'lastMan' && (
            <div className="rounded-lg border border-accent-200 dark:border-accent-700 bg-accent-50 dark:bg-accent-900/20 px-3 py-2.5 text-sm">
              <p className="font-semibold text-accent-800 dark:text-accent-200">Last man</p>
              <p className="mt-1 text-accent-700 dark:text-accent-300">
                Is the correct player selected as the incoming batsman? Change below if someone else should come in next.
              </p>
            </div>
          )}
          <Select label="Dismissed Player" value={dismissedId} onChange={e => setDismissedId(e.target.value)}>
            <option value={innings.currentStrikerId}>{striker?.name} (Striker)</option>
            {innings.currentNonStrikerId ? (
              <option value={innings.currentNonStrikerId}>{nonStriker?.name} (Non-Striker)</option>
            ) : null}
          </Select>
          <Select
            label="Dismissal Type"
            value={dismissalType}
            onChange={e => {
              const v = e.target.value
              setDismissalType(v)
              if (v !== 'run_out') setRunOutRunsCompleted(0)
              if (!['caught', 'run_out', 'stumped'].includes(v)) setFielderId('')
            }}
          >
            {DISMISSAL_TYPES.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
          </Select>
          {dismissalType === 'run_out' && (
            <div>
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                Runs completed before the run out (adds to team total, strike rotation, and batting scores)
              </p>
              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRunOutRunsCompleted(n)}
                    className={`min-w-[2.5rem] px-2 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                      runOutRunsCompleted === n
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}
          {['caught', 'run_out', 'stumped'].includes(dismissalType) && (
            <Select
              label="Fielder / Wicket-keeper"
              value={fielderId}
              onChange={e => setFielderId(e.target.value)}
            >
              <option value="">-- Select fielder --</option>
              {bowlingTeam?.players.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          )}
          {availableBatsmen.length > 0 && (
            <Select
              label={lastWicketContext === 'lastMan' ? 'Incoming batsman (last man) — change if needed' : 'New Batsman'}
              value={newBatsmanId}
              onChange={e => setNewBatsmanId(e.target.value)}
            >
              {lastWicketContext !== 'lastMan' && <option value="">-- Select new batsman --</option>}
              {availableBatsmen.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          )}
          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setShowWicket(false)
                setPendingBall(null)
                setLastWicketContext(null)
                setNewBatsmanId('')
                setWantLastManChance(false)
                setRunOutRunsCompleted(0)
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleWicketConfirm}
              disabled={lastWicketContext === 'lastMan' && !newBatsmanId}
              className="flex-1"
            >
              {lastWicketContext === 'allOut'
                ? (wantLastManChance ? 'Confirm wicket — continue with last man' : 'Confirm last wicket (all out)')
                : 'Confirm Wicket'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Extras modal */}
      <Modal
        isOpen={showExtras}
        onClose={() => {
          setShowExtras(false)
          setExtrasCreditRunsToStriker(false)
        }}
        title={`${extrasType === 'wide' ? 'Wide' : extrasType === 'noball' ? 'No Ball' : extrasType === 'legbye' ? 'Leg Bye' : 'Bye'}`}
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {extrasType === 'wide' || extrasType === 'noball' ? 'Additional overthrow runs (beyond the penalty)' : 'Runs scored'}
            </label>
            <div className="flex gap-2 mt-2 flex-wrap">
              {[0, 1, 2, 3, 4, 5, 6].map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setExtrasRuns(n)}
                  className={`w-9 h-9 rounded-lg text-sm font-semibold transition-colors ${extrasRuns === n ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          {(extrasType === 'wide' || extrasType === 'noball') && extrasRuns > 0 && (
            <label className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-900/30 px-3 py-2.5">
              <input
                type="checkbox"
                className="mt-0.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                checked={extrasCreditRunsToStriker}
                onChange={(e) => setExtrasCreditRunsToStriker(e.target.checked)}
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Add these <strong className="font-semibold text-gray-900 dark:text-white">{extrasRuns}</strong> run{extrasRuns !== 1 ? 's' : ''} to the striker&apos;s score (the wide/no-ball run stays extras only).
              </span>
            </label>
          )}
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                setShowExtras(false)
                setExtrasCreditRunsToStriker(false)
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button onClick={handleExtrasConfirm} className="flex-1">Confirm</Button>
          </div>
        </div>
      </Modal>

      {/* New bowler modal */}
      <Modal isOpen={showBowlerSelect} onClose={() => setShowBowlerSelect(false)} title="Over Complete - Select Bowler" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Who will bowl the next over?</p>
          <Select value={newBowlerId} onChange={e => setNewBowlerId(e.target.value)}>
            <option value="">-- Select bowler --</option>
            {bowlingTeam?.players
              .filter(p => p.id !== innings.currentBowlerId)
              .map(p => <option key={p.id} value={p.id}>{p.name}</option>)
            }
          </Select>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setShowBowlerSelect(false)} className="flex-1">Same Bowler</Button>
            <Button onClick={handleBowlerConfirm} disabled={!newBowlerId} className="flex-1">Confirm</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
