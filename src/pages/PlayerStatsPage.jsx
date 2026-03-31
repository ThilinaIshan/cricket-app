import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCricketState } from '../context/CricketContext'
import {
  computeTournamentLeaderboards,
  computePlayerMatchHistory,
  computeTournamentCatchesLeaderboard,
} from '../utils/scorecardCalculators'
import { dismissalLabel } from '../utils/helpers'

// ── Shared pill ─────────────────────────────────────────────────────────────
function Pill({ label, value, color = 'neutral' }) {
  const colors = {
    neutral: 'bg-gray-100 dark:bg-gray-700/60 text-gray-900 dark:text-white',
    blue:    'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300',
    red:     'bg-danger-50 dark:bg-danger-900/30 text-danger-700 dark:text-danger-300',
    green:   'bg-accent-50 dark:bg-accent-900/30 text-accent-700 dark:text-accent-300',
    amber:   'bg-warning-50 dark:bg-warning-900/20 text-warning-700 dark:text-warning-400',
  }
  return (
    <div className={`flex flex-col items-center px-3 py-2.5 rounded-xl ${colors[color]}`}>
      <span className="text-lg font-bold leading-tight">{value}</span>
      <span className="text-xs text-gray-400 dark:text-gray-400 mt-0.5 whitespace-nowrap">{label}</span>
    </div>
  )
}

// ── Section wrapper with a coloured left-border header ───────────────────────
function Section({ title, icon, accent, children }) {
  const accents = {
    blue: {
      bar: 'bg-primary-600 dark:bg-primary-700',
      badge: 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200',
      border: 'border-primary-200 dark:border-primary-800',
    },
    red: {
      bar: 'bg-danger-500 dark:bg-danger-700',
      badge: 'bg-danger-100 dark:bg-danger-900/50 text-danger-700 dark:text-danger-200',
      border: 'border-danger-200 dark:border-danger-800',
    },
  }
  const a = accents[accent]
  return (
    <div className={`rounded-xl border ${a.border} bg-white dark:bg-gray-800 overflow-hidden shadow-sm`}>
      {/* Coloured header bar */}
      <div className={`${a.bar} px-5 py-3 flex items-center gap-2`}>
        <span className="text-lg">{icon}</span>
        <span className="text-white font-semibold tracking-wide text-sm uppercase">{title}</span>
      </div>
      <div className="px-5 py-4">{children}</div>
    </div>
  )
}

// ── Mini stat box used in match-by-match cards ───────────────────────────────
function MiniBox({ label, value, bold = false }) {
  return (
    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg px-2 py-1.5 text-center">
      <div className={`text-sm ${bold ? 'font-bold text-gray-900 dark:text-white' : 'font-semibold text-gray-800 dark:text-gray-200'}`}>{value}</div>
      <div className="text-xs text-gray-400 mt-0.5">{label}</div>
    </div>
  )
}

// ── Sub-heading divider inside a section ─────────────────────────────────────
function SubHeading({ children }) {
  return (
    <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2 mt-4 first:mt-0">
      {children}
    </p>
  )
}

export default function PlayerStatsPage() {
  const { tournamentId, playerId } = useParams()
  const state = useCricketState()

  const tournament = state?.tournaments?.find(t => t.id === tournamentId)
  if (!tournament) return <div className="text-center py-20 text-gray-400">Tournament not found.</div>

  const team = tournament.teams.find(t => t.players.some(p => p.id === playerId))
  const player = team?.players.find(p => p.id === playerId)
  if (!player) return <div className="text-center py-20 text-gray-400">Player not found.</div>

  const { batting: battingLb, bowling: bowlingLb } = computeTournamentLeaderboards(tournament)
  const catchesLb = computeTournamentCatchesLeaderboard(tournament)
  const cat = catchesLb.find(r => r.playerId === playerId)
  const bat = battingLb.find(r => r.playerId === playerId)
  const bowl = bowlingLb.find(r => r.playerId === playerId)
  const matchHistory = computePlayerMatchHistory(tournament, playerId)

  const [expandedMatchIds, setExpandedMatchIds] = useState(() => new Set())

  function toggleMatchExpanded(matchId) {
    setExpandedMatchIds(prev => {
      const next = new Set(prev)
      if (next.has(matchId)) next.delete(matchId)
      else next.add(matchId)
      return next
    })
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Sticky below app navbar (h-14): breadcrumb + title stay visible while scrolling */}
      <div className="sticky top-14 z-40 -mx-3 sm:mx-0 px-3 sm:px-0 py-3 mb-4 space-y-4 bg-gray-50/95 dark:bg-gray-950/95 backdrop-blur-md border-b border-gray-200/70 dark:border-gray-700/70 shadow-sm">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-400">
          <Link to="/" className="hover:text-gray-600 dark:hover:text-gray-300 shrink-0">Home</Link>
          <span className="text-gray-500 dark:text-gray-600 shrink-0">/</span>
          <Link to={`/tournaments/${tournamentId}`} className="hover:text-gray-600 dark:hover:text-gray-300 truncate max-w-[140px] sm:max-w-none">{tournament.name}</Link>
          <span className="text-gray-500 dark:text-gray-600 shrink-0">/</span>
          <Link to={`/tournaments/${tournamentId}/stats`} className="hover:text-gray-600 dark:hover:text-gray-300 shrink-0">Stats</Link>
          <span className="text-gray-500 dark:text-gray-600 shrink-0">/</span>
          <span className="text-gray-700 dark:text-gray-300 font-medium truncate">{player.name}</span>
        </nav>

        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center text-primary-700 dark:text-primary-300 text-xl sm:text-2xl font-bold shrink-0">
            {player.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">{player.name}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 truncate">
              {team?.name}
              {team?.captainId === playerId && (
                <span className="text-primary-600 dark:text-primary-400 font-semibold"> · Captain</span>
              )}
              {' '}
              &nbsp;·&nbsp; {tournament.name}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
      {/* ── BATTING TOTALS ────────────────────────────────────────────── */}
      <Section title="Batting — Tournament Totals" icon="🏏" accent="blue">
        {bat ? (
          <>
            <SubHeading>Overview</SubHeading>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              <Pill label="Innings"    value={bat.innings}      color="neutral" />
              <Pill label="Runs"       value={bat.runs}         color="blue" />
              <Pill label="High Score" value={bat.highScore}    color="neutral" />
              <Pill label="Average"    value={bat.average}      color="neutral" />
              <Pill label="Strike Rate" value={bat.strikeRate}  color="neutral" />
              <Pill label="Balls Faced" value={bat.balls}       color="neutral" />
            </div>

            <SubHeading>Shot breakdown</SubHeading>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              <Pill label="Sixes (6s)"   value={bat.sixes}    color="blue" />
              <Pill label="Fours (4s)"   value={bat.fours}    color="blue" />
              <Pill label="Threes (3s)"  value={bat.threes}   color="neutral" />
              <Pill label="Twos (2s)"    value={bat.twos}     color="neutral" />
              <Pill label="Singles (1s)" value={bat.singles}  color="neutral" />
              <Pill label="Dot Balls"    value={bat.dots}     color="neutral" />
              <Pill label="Times Out"    value={bat.outs}     color="neutral" />
            </div>
          </>
        ) : (
          <p className="text-sm text-gray-400 text-center py-4">No batting data for this tournament.</p>
        )}
      </Section>

      {/* ── BOWLING TOTALS ────────────────────────────────────────────── */}
      <Section title="Bowling — Tournament Totals" icon="⚾" accent="red">
        {bowl ? (
          <>
            <SubHeading>Overview</SubHeading>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              <Pill label="Innings"   value={bowl.innings}        color="neutral" />
              <Pill label="Wickets"   value={bowl.wickets}        color="red" />
              <Pill label="Runs Given" value={bowl.runsConceded}  color="neutral" />
              <Pill label="Overs"     value={bowl.overs}          color="neutral" />
              <Pill label="Economy"   value={bowl.economy}        color="neutral" />
              <Pill label="Average"   value={bowl.average}        color="neutral" />
            </div>

            <SubHeading>Performance</SubHeading>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <Pill label="Best Figures" value={bowl.bestFigures} color="green" />
              <Pill label="Maiden Overs" value={bowl.maidens}     color="green" />
              <Pill label="Wides"        value={bowl.wides}       color="amber" />
              <Pill label="No Balls"     value={bowl.noBalls}     color="amber" />
            </div>

            <SubHeading>Runs conceded breakdown</SubHeading>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Pill
                label="Sixes hit off you"
                value={`${bowl.sixes} × 6 = ${bowl.sixes * 6}r`}
                color="red"
              />
              <Pill
                label="Fours hit off you"
                value={`${bowl.fours} × 4 = ${bowl.fours * 4}r`}
                color="red"
              />
              <Pill
                label="Extras conceded"
                value={`${bowl.wides + bowl.noBalls}r`}
                color="amber"
              />
              <Pill
                label="Other runs"
                value={`${Math.max(0, bowl.runsConceded - bowl.sixes * 6 - bowl.fours * 4 - bowl.wides - bowl.noBalls)}r`}
                color="neutral"
              />
            </div>
          </>
        ) : (
          <p className="text-sm text-gray-400 text-center py-4">No bowling data for this tournament.</p>
        )}
      </Section>

      {/* ── FIELDING (CATCHES) ─────────────────────────────────────────── */}
      <Section title="Fielding — Catches (tournament)" icon="🧤" accent="blue">
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
          Tournament total for dismissals recorded as <strong className="font-medium text-gray-600 dark:text-gray-300">Caught</strong> with you as the credited fielder.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <Pill label="Catches" value={cat?.catches ?? 0} color="green" />
          <Pill
            label="Tournament rank"
            value={cat ? catchesLb.findIndex(r => r.playerId === playerId) + 1 : '—'}
            color="neutral"
          />
        </div>
      </Section>

      {/* ── MATCH BY MATCH ────────────────────────────────────────────── */}
      <div>
        <h2 className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-3">Match by Match</h2>
        {matchHistory.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 text-center">
            <p className="text-sm text-gray-400">No matches played yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {matchHistory.map((m, i) => {
              const isOpen = expandedMatchIds.has(m.matchId)
              return (
              <div key={m.matchId} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden shadow-sm">

                {/* Match header — tap to expand / collapse details */}
                <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleMatchExpanded(m.matchId)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left rounded-lg py-0.5 -my-0.5 -ml-1 pl-1 pr-2 hover:bg-gray-200/60 dark:hover:bg-gray-600/40 transition-colors group"
                  >
                    <svg
                      className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      fill="none" viewBox="0 0 24 24" stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                    <div className="min-w-0">
                      <span className="text-xs text-gray-400">Match {i + 1}</span>
                      <span className="text-sm font-semibold text-gray-800 dark:text-gray-200 block truncate group-hover:text-gray-900 dark:group-hover:text-white">
                        {m.matchName}
                      </span>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {m.result && (
                      <span className="text-xs font-medium text-accent-600 dark:text-accent-400 max-w-[140px] sm:max-w-none truncate text-right">
                        {m.result.description}
                      </span>
                    )}
                    <Link
                      to={`/tournaments/${tournamentId}/matches/${m.matchId}/scorecard`}
                      onClick={e => e.stopPropagation()}
                      className="text-xs text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap"
                    >
                      Scorecard →
                    </Link>
                  </div>
                </div>

                {isOpen && (
                <div className="divide-y divide-gray-100 dark:divide-gray-700">

                  {/* Batting section of this match */}
                  <div className="px-4 py-3">
                    <div className="flex items-center gap-2 mb-2.5">
                      <span className="w-1.5 h-5 rounded-full bg-primary-500 inline-block"></span>
                      <p className="text-xs font-bold text-primary-600 dark:text-primary-400 uppercase tracking-wider">Batting</p>
                      {m.batting?.againstTeam && (
                        <span className="text-xs text-gray-400">vs {m.batting.againstTeam}</span>
                      )}
                    </div>
                    {m.batting ? (
                      <>
                        <div className="flex items-baseline gap-2 mb-3">
                          <span className="text-3xl font-bold text-gray-900 dark:text-white">{m.batting.runs}</span>
                          <span className="text-sm text-gray-400">
                            ({m.batting.balls}b) &nbsp;·&nbsp;
                            <span className={m.batting.isOut ? 'text-danger-500' : 'text-accent-500 font-medium'}>
                              {m.batting.isOut ? dismissalLabel(m.batting.dismissalType) : 'not out'}
                            </span>
                            {m.batting.isOut && m.batting.fielderName && (
                              <span className="text-gray-400"> · {m.batting.fielderName}</span>
                            )}
                          </span>
                        </div>
                        <div className="grid grid-cols-6 gap-1.5">
                          <MiniBox label="6s" value={m.batting.sixes} bold />
                          <MiniBox label="4s" value={m.batting.fours} bold />
                          <MiniBox label="3s" value={m.batting.threes} />
                          <MiniBox label="2s" value={m.batting.twos} />
                          <MiniBox label="1s" value={m.batting.singles} />
                          <MiniBox label="Dots" value={m.batting.dots} />
                        </div>
                        <p className="text-xs text-gray-400 mt-2">
                          Strike Rate: <span className="font-semibold text-gray-600 dark:text-gray-300">{m.batting.strikeRate}</span>
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-gray-400 italic">Did not bat</p>
                    )}
                  </div>

                  {/* Bowling section of this match */}
                  <div className="px-4 py-3">
                    <div className="flex items-center gap-2 mb-2.5">
                      <span className="w-1.5 h-5 rounded-full bg-danger-500 inline-block"></span>
                      <p className="text-xs font-bold text-danger-600 dark:text-danger-400 uppercase tracking-wider">Bowling</p>
                      {m.bowling?.againstTeam && (
                        <span className="text-xs text-gray-400">vs {m.bowling.againstTeam}</span>
                      )}
                    </div>
                    {m.bowling ? (
                      <>
                        <div className="flex items-baseline gap-2 mb-3">
                          <span className="text-3xl font-bold text-danger-600 dark:text-danger-400">
                            {m.bowling.wickets}/{m.bowling.runsConceded}
                          </span>
                          <span className="text-sm text-gray-400">
                            ({m.bowling.overs} ov) &nbsp;·&nbsp; Econ: {m.bowling.economy}
                          </span>
                        </div>

                        {/* How runs were scored off this bowler */}
                        <p className="text-xs text-gray-400 font-medium mb-1.5">Runs scored off you:</p>
                        <div className="grid grid-cols-4 gap-1.5 mb-2">
                          <div className="bg-danger-50 dark:bg-danger-900/20 rounded-lg px-2 py-1.5 text-center">
                            <div className="text-sm font-bold text-danger-700 dark:text-danger-300">
                              {m.bowling.sixes}
                            </div>
                            <div className="text-xs text-gray-400">6s hit</div>
                            <div className="text-xs text-danger-500 font-medium">{m.bowling.sixes * 6}r</div>
                          </div>
                          <div className="bg-danger-50 dark:bg-danger-900/20 rounded-lg px-2 py-1.5 text-center">
                            <div className="text-sm font-bold text-danger-700 dark:text-danger-300">
                              {m.bowling.fours}
                            </div>
                            <div className="text-xs text-gray-400">4s hit</div>
                            <div className="text-xs text-danger-500 font-medium">{m.bowling.fours * 4}r</div>
                          </div>
                          <div className="bg-warning-50 dark:bg-warning-900/20 rounded-lg px-2 py-1.5 text-center">
                            <div className="text-sm font-bold text-warning-700 dark:text-warning-300">
                              {m.bowling.wides + m.bowling.noBalls}
                            </div>
                            <div className="text-xs text-gray-400">Extras</div>
                            <div className="text-xs text-warning-500 font-medium">
                              Wd:{m.bowling.wides} Nb:{m.bowling.noBalls}
                            </div>
                          </div>
                          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg px-2 py-1.5 text-center">
                            <div className="text-sm font-bold text-gray-800 dark:text-gray-200">
                              {Math.max(0, m.bowling.runsConceded - m.bowling.sixes * 6 - m.bowling.fours * 4 - m.bowling.wides - m.bowling.noBalls)}
                            </div>
                            <div className="text-xs text-gray-400">Other runs</div>
                            <div className="text-xs text-gray-400 font-medium">1s/2s/3s</div>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <MiniBox label="Dot Balls" value={m.bowling.dots} />
                          <MiniBox label="Maidens"   value={m.bowling.maidens} />
                          <MiniBox label="Wickets"   value={m.bowling.wickets} bold />
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-gray-400 italic">Did not bowl</p>
                    )}
                  </div>

                  {m.fielding != null && (
                    <div className="px-4 py-3">
                      <div className="flex items-center gap-2 mb-2.5">
                        <span className="w-1.5 h-5 rounded-full bg-accent-500 inline-block" />
                        <p className="text-xs font-bold text-accent-600 dark:text-accent-400 uppercase tracking-wider">
                          Fielding
                        </p>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-accent-600 dark:text-accent-400">
                          {m.fielding.catches}
                        </span>
                        <span className="text-sm text-gray-400">catches (caught)</span>
                      </div>
                    </div>
                  )}

                </div>
                )}
              </div>
            )
            })}
          </div>
        )}
      </div>
      </div>
    </div>
  )
}
