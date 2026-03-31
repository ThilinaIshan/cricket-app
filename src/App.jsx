import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import DashboardPage from './pages/DashboardPage'
import TournamentWizardPage from './pages/TournamentWizardPage'
import TournamentDetailPage from './pages/TournamentDetailPage'
import TournamentStatsPage from './pages/TournamentStatsPage'
import PointsTablePage from './pages/PointsTablePage'
import TeamDetailPage from './pages/TeamDetailPage'
import PlayerStatsPage from './pages/PlayerStatsPage'
import MatchDetailPage from './pages/MatchDetailPage'
import LiveScoringPage from './pages/LiveScoringPage'
import ScorecardViewPage from './pages/ScorecardViewPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="tournaments/new" element={<TournamentWizardPage />} />
          <Route path="tournaments/:tournamentId" element={<TournamentDetailPage />} />
          <Route path="tournaments/:tournamentId/stats" element={<TournamentStatsPage />} />
          <Route path="tournaments/:tournamentId/points" element={<PointsTablePage />} />
          <Route path="tournaments/:tournamentId/teams/:teamId" element={<TeamDetailPage />} />
          <Route path="tournaments/:tournamentId/players/:playerId" element={<PlayerStatsPage />} />
          <Route path="tournaments/:tournamentId/matches/:matchId" element={<MatchDetailPage />} />
          <Route path="tournaments/:tournamentId/matches/:matchId/score" element={<LiveScoringPage />} />
          <Route path="tournaments/:tournamentId/matches/:matchId/scorecard" element={<ScorecardViewPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
