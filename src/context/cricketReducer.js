export const ACTIONS = {
  // Tournaments
  CREATE_TOURNAMENT: 'CREATE_TOURNAMENT',
  EDIT_TOURNAMENT: 'EDIT_TOURNAMENT',
  DELETE_TOURNAMENT: 'DELETE_TOURNAMENT',
  // Teams
  ADD_TEAM: 'ADD_TEAM',
  EDIT_TEAM: 'EDIT_TEAM',
  DELETE_TEAM: 'DELETE_TEAM',
  // Players
  ADD_PLAYER: 'ADD_PLAYER',
  EDIT_PLAYER: 'EDIT_PLAYER',
  DELETE_PLAYER: 'DELETE_PLAYER',
  SET_TEAM_CAPTAIN: 'SET_TEAM_CAPTAIN',
  // Matches
  ADD_MATCH: 'ADD_MATCH',
  DELETE_MATCH: 'DELETE_MATCH',
  START_INNINGS: 'START_INNINGS',
  END_INNINGS: 'END_INNINGS',
  COMPLETE_MATCH: 'COMPLETE_MATCH',
  // Super over (after main match tie)
  BEGIN_SUPER_OVER: 'BEGIN_SUPER_OVER',
  START_SUPER_OVER_INNINGS: 'START_SUPER_OVER_INNINGS',
  END_SUPER_OVER_INNINGS: 'END_SUPER_OVER_INNINGS',
  ADD_SUPER_OVER_BALL: 'ADD_SUPER_OVER_BALL',
  UNDO_SUPER_OVER_BALL: 'UNDO_SUPER_OVER_BALL',
  SET_SUPER_OVER_PLAYERS: 'SET_SUPER_OVER_PLAYERS',
  // Scoring
  ADD_BALL: 'ADD_BALL',
  UNDO_LAST_BALL: 'UNDO_LAST_BALL',
  SET_CURRENT_PLAYERS: 'SET_CURRENT_PLAYERS',
  // System
  LOAD_STATE: 'LOAD_STATE',
}

function updateTournament(tournaments, tournamentId, updater) {
  return tournaments.map(t => t.id === tournamentId ? updater(t) : t)
}

function updateMatch(tournament, matchId, updater) {
  return {
    ...tournament,
    matches: tournament.matches.map(m => m.id === matchId ? updater(m) : m),
  }
}

export function cricketReducer(state, action) {
  const { type, payload } = action

  switch (type) {
    case ACTIONS.LOAD_STATE:
      return payload

    case ACTIONS.CREATE_TOURNAMENT:
      return { ...state, tournaments: [...state.tournaments, payload.tournament] }

    case ACTIONS.EDIT_TOURNAMENT:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          name: payload.name ?? t.name,
          date: payload.date ?? t.date,
          venue: payload.venue ?? t.venue,
          format: payload.format ?? t.format,
          defaultOversPerInnings: payload.defaultOversPerInnings ?? t.defaultOversPerInnings,
          defaultBallsPerOver: payload.defaultBallsPerOver ?? t.defaultBallsPerOver,
        })),
      }

    case ACTIONS.DELETE_TOURNAMENT:
      return { ...state, tournaments: state.tournaments.filter(t => t.id !== payload.tournamentId) }

    case ACTIONS.ADD_TEAM:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          teams: [...t.teams, payload.team],
        })),
      }

    case ACTIONS.EDIT_TEAM:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          teams: t.teams.map(tm => tm.id === payload.teamId ? { ...tm, name: payload.name } : tm),
        })),
      }

    case ACTIONS.DELETE_TEAM:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          teams: t.teams.filter(tm => tm.id !== payload.teamId),
        })),
      }

    case ACTIONS.ADD_PLAYER:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          teams: t.teams.map(tm =>
            tm.id === payload.teamId
              ? { ...tm, players: [...tm.players, payload.player] }
              : tm
          ),
        })),
      }

    case ACTIONS.EDIT_PLAYER:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          teams: t.teams.map(tm =>
            tm.id === payload.teamId
              ? {
                  ...tm,
                  players: tm.players.map(p =>
                    p.id === payload.playerId ? { ...p, name: payload.name } : p
                  ),
                }
              : tm
          ),
        })),
      }

    case ACTIONS.DELETE_PLAYER:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          teams: t.teams.map(tm =>
            tm.id === payload.teamId
              ? {
                  ...tm,
                  players: tm.players.filter(p => p.id !== payload.playerId),
                  ...(tm.captainId === payload.playerId ? { captainId: undefined } : {}),
                }
              : tm
          ),
        })),
      }

    case ACTIONS.SET_TEAM_CAPTAIN:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          teams: t.teams.map((tm) => {
            if (tm.id !== payload.teamId) return tm
            const cid = payload.captainId
            if (cid == null || cid === '') {
              const next = { ...tm }
              delete next.captainId
              return next
            }
            const valid = tm.players.some((p) => p.id === cid)
            return valid ? { ...tm, captainId: cid } : tm
          }),
        })),
      }

    case ACTIONS.ADD_MATCH:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          matches: [...t.matches, payload.match],
        })),
      }

    case ACTIONS.DELETE_MATCH:
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, payload.tournamentId, t => ({
          ...t,
          matches: t.matches.filter(m => m.id !== payload.matchId),
        })),
      }

    case ACTIONS.START_INNINGS: {
      const { tournamentId, matchId, inningsKey, battingTeamId, bowlingTeamId, strikerId, nonStrikerId, bowlerId } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => ({
            ...m,
            status: inningsKey === 'first' ? 'innings1' : 'innings2',
            innings: {
              ...m.innings,
              [inningsKey]: {
                battingTeamId,
                bowlingTeamId,
                balls: [],
                currentStrikerId: strikerId,
                currentNonStrikerId: nonStrikerId,
                currentBowlerId: bowlerId,
                battingOrder: [strikerId, nonStrikerId],
                isCompleted: false,
                lastManChanceActive: false,
              },
            },
          }))
        ),
      }
    }

    case ACTIONS.END_INNINGS: {
      const { tournamentId, matchId, inningsKey } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => ({
            ...m,
            innings: {
              ...m.innings,
              [inningsKey]: { ...m.innings[inningsKey], isCompleted: true },
            },
          }))
        ),
      }
    }

    case ACTIONS.COMPLETE_MATCH: {
      const { tournamentId, matchId, result } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => ({ ...m, status: 'completed', result: result ?? null }))
        ),
      }
    }

    case ACTIONS.BEGIN_SUPER_OVER: {
      const { tournamentId, matchId } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => ({
            ...m,
            status: 'super_over',
            superOver: { innings: { first: null, second: null } },
          }))
        ),
      }
    }

    case ACTIONS.START_SUPER_OVER_INNINGS: {
      const { tournamentId, matchId, inningsKey, battingTeamId, bowlingTeamId, strikerId, nonStrikerId, bowlerId } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => ({
            ...m,
            status: inningsKey === 'first' ? 'so_innings1' : 'so_innings2',
            superOver: {
              ...(m.superOver ?? { innings: { first: null, second: null } }),
              innings: {
                ...(m.superOver?.innings ?? { first: null, second: null }),
                [inningsKey]: {
                  battingTeamId,
                  bowlingTeamId,
                  balls: [],
                  currentStrikerId: strikerId,
                  currentNonStrikerId: nonStrikerId,
                  currentBowlerId: bowlerId,
                  battingOrder: [strikerId, nonStrikerId],
                  isCompleted: false,
                  lastManChanceActive: false,
                },
              },
            },
          }))
        ),
      }
    }

    case ACTIONS.END_SUPER_OVER_INNINGS: {
      const { tournamentId, matchId, inningsKey } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => {
            const base = m.superOver ?? { innings: { first: null, second: null } }
            const inn = base.innings[inningsKey]
            if (!inn) return m
            return {
              ...m,
              status: inningsKey === 'first' ? 'super_over' : m.status,
              superOver: {
                ...base,
                innings: {
                  ...base.innings,
                  [inningsKey]: { ...inn, isCompleted: true },
                },
              },
            }
          })
        ),
      }
    }

    case ACTIONS.ADD_SUPER_OVER_BALL: {
      const { tournamentId, matchId, inningsKey, ball, newStrikerId, newNonStrikerId, newBattingOrder } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => {
            const base = m.superOver ?? { innings: { first: null, second: null } }
            const inn = base.innings[inningsKey]
            if (!inn) return m
            return {
              ...m,
              superOver: {
                ...base,
                innings: {
                  ...base.innings,
                  [inningsKey]: {
                    ...inn,
                    balls: [...inn.balls, ball],
                    currentStrikerId: newStrikerId,
                    currentNonStrikerId: newNonStrikerId,
                    battingOrder: newBattingOrder ?? inn.battingOrder,
                  },
                },
              },
            }
          })
        ),
      }
    }

    case ACTIONS.UNDO_SUPER_OVER_BALL: {
      const { tournamentId, matchId, inningsKey, prevStrikerId, prevNonStrikerId, prevBowlerId } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => {
            const base = m.superOver ?? { innings: { first: null, second: null } }
            const inn = base.innings[inningsKey]
            if (!inn) return m
            const team = t.teams.find(tm => tm.id === inn.battingTeamId)
            const squad = team?.players.length ?? 11
            const newBalls = inn.balls.slice(0, -1)
            const wkts = newBalls.filter(b => b.isWicket).length
            const lastManChanceActive =
              inn.lastManChanceActive && wkts >= squad - 1
            return {
              ...m,
              superOver: {
                ...base,
                innings: {
                  ...base.innings,
                  [inningsKey]: {
                    ...inn,
                    balls: newBalls,
                    currentStrikerId: prevStrikerId,
                    currentNonStrikerId: prevNonStrikerId,
                    currentBowlerId: prevBowlerId,
                    lastManChanceActive,
                  },
                },
              },
            }
          })
        ),
      }
    }

    case ACTIONS.SET_SUPER_OVER_PLAYERS: {
      const {
        tournamentId,
        matchId,
        inningsKey,
        strikerId,
        nonStrikerId,
        bowlerId,
        clearNonStriker,
        lastManChanceActive,
        battingOrder,
      } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => {
            const base = m.superOver ?? { innings: { first: null, second: null } }
            const inn = base.innings[inningsKey]
            if (!inn) return m
            return {
              ...m,
              superOver: {
                ...base,
                innings: {
                  ...base.innings,
                  [inningsKey]: {
                    ...inn,
                    currentStrikerId: strikerId ?? inn.currentStrikerId,
                    currentNonStrikerId: clearNonStriker
                      ? null
                      : (nonStrikerId !== undefined ? nonStrikerId : inn.currentNonStrikerId),
                    currentBowlerId: bowlerId ?? inn.currentBowlerId,
                    ...(lastManChanceActive !== undefined
                      ? { lastManChanceActive }
                      : {}),
                    ...(battingOrder !== undefined ? { battingOrder } : {}),
                  },
                },
              },
            }
          })
        ),
      }
    }

    case ACTIONS.ADD_BALL: {
      const { tournamentId, matchId, inningsKey, ball, newStrikerId, newNonStrikerId, newBattingOrder } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => ({
            ...m,
            innings: {
              ...m.innings,
              [inningsKey]: {
                ...m.innings[inningsKey],
                balls: [...m.innings[inningsKey].balls, ball],
                currentStrikerId: newStrikerId,
                currentNonStrikerId: newNonStrikerId,
                battingOrder: newBattingOrder ?? m.innings[inningsKey].battingOrder,
              },
            },
          }))
        ),
      }
    }

    case ACTIONS.UNDO_LAST_BALL: {
      const { tournamentId, matchId, inningsKey, prevStrikerId, prevNonStrikerId, prevBowlerId } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => {
            const inn = m.innings[inningsKey]
            const balls = inn.balls
            const team = t.teams.find(tm => tm.id === inn.battingTeamId)
            const squad = team?.players.length ?? 11
            const newBalls = balls.slice(0, -1)
            const wkts = newBalls.filter(b => b.isWicket).length
            const lastManChanceActive =
              inn.lastManChanceActive && wkts >= squad - 1
            return {
              ...m,
              innings: {
                ...m.innings,
                [inningsKey]: {
                  ...inn,
                  balls: newBalls,
                  currentStrikerId: prevStrikerId,
                  currentNonStrikerId: prevNonStrikerId,
                  currentBowlerId: prevBowlerId,
                  lastManChanceActive,
                },
              },
            }
          })
        ),
      }
    }

    case ACTIONS.SET_CURRENT_PLAYERS: {
      const {
        tournamentId,
        matchId,
        inningsKey,
        strikerId,
        nonStrikerId,
        bowlerId,
        clearNonStriker,
        lastManChanceActive,
        battingOrder,
      } = payload
      return {
        ...state,
        tournaments: updateTournament(state.tournaments, tournamentId, t =>
          updateMatch(t, matchId, m => {
            const inn = m.innings[inningsKey]
            return {
              ...m,
              innings: {
                ...m.innings,
                [inningsKey]: {
                  ...inn,
                  currentStrikerId: strikerId ?? inn.currentStrikerId,
                  currentNonStrikerId: clearNonStriker
                    ? null
                    : (nonStrikerId !== undefined ? nonStrikerId : inn.currentNonStrikerId),
                  currentBowlerId: bowlerId ?? inn.currentBowlerId,
                  ...(lastManChanceActive !== undefined
                    ? { lastManChanceActive }
                    : {}),
                  ...(battingOrder !== undefined ? { battingOrder } : {}),
                },
              },
            }
          })
        ),
      }
    }

    default:
      return state
  }
}
