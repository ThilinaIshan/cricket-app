import { Link } from 'react-router-dom'
import { useCricketState } from '../context/CricketContext'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import { formatDate } from '../utils/helpers'
import { SITE_BRANDING } from '../config/siteBranding'
import clubLogo from '../assets/Media (1).jpg'

export default function DashboardPage() {
  const state = useCricketState()
  const tournaments = state?.tournaments ?? []

  const totalMatches = tournaments.reduce((a, t) => a + t.matches.length, 0)
  const liveStatuses = ['innings1', 'innings2', 'super_over', 'so_innings1', 'so_innings2']
  const liveMatches = tournaments.reduce(
    (a, t) => a + t.matches.filter(m => liveStatuses.includes(m.status)).length,
    0
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex flex-col items-center sm:flex-row sm:items-center gap-4 sm:gap-6 min-w-0 sm:flex-1">
          <img
            src={clubLogo}
            alt=""
            className="w-32 h-32 sm:w-40 sm:h-40 object-contain shrink-0 rounded-2xl shadow-lg border border-gray-200/80 dark:border-gray-600/80 bg-white dark:bg-gray-900/50"
          />
          <div className="text-center sm:text-left min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{SITE_BRANDING.appName}</h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 max-w-md">
              {SITE_BRANDING.organization} — {SITE_BRANDING.tagline}
            </p>
          </div>
        </div>
        <Link to="/tournaments/new" className="shrink-0 self-center sm:self-start">
          <Button size="md">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="hidden sm:inline">New Tournament</span>
            <span className="sm:hidden">New</span>
          </Button>
        </Link>
      </div>

      {/* Stats row */}
      {tournaments.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <Card>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">Tournaments</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1">{tournaments.length}</p>
          </Card>
          <Card>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">Matches</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1">{totalMatches}</p>
          </Card>
          <Card>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">Live Now</p>
            <p className="text-xl sm:text-2xl font-bold text-danger-500 mt-1">{liveMatches}</p>
          </Card>
        </div>
      )}

      {/* Tournament list */}
      {tournaments.length === 0 ? (
        <EmptyState
          title="No tournaments yet"
          description="Create your first tournament to get started with live scoring."
          action={
            <Link to="/tournaments/new">
              <Button>Create Tournament</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-gray-700 dark:text-gray-300">Tournaments</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tournaments.map(t => {
              const live = t.matches.filter(m => liveStatuses.includes(m.status)).length
              const completed = t.matches.filter(m => m.status === 'completed').length
              return (
                <Link key={t.id} to={`/tournaments/${t.id}`}>
                  <Card className="hover:shadow-md hover:border-primary-300 dark:hover:border-primary-700 transition-all cursor-pointer">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <h3 className="font-semibold text-gray-900 dark:text-white leading-tight">{t.name}</h3>
                      <Badge status={t.format}>{t.format === 'league' ? 'League' : 'Knockout'}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                      {t.venue && <span>{t.venue} · </span>}
                      {formatDate(t.date)}
                    </p>
                    <div className="flex gap-3 text-xs text-gray-500 dark:text-gray-400">
                      <span>{t.teams.length} teams</span>
                      <span>{t.matches.length} matches</span>
                      {live > 0 && <span className="text-danger-500 font-medium">● {live} live</span>}
                      {completed > 0 && <span className="text-accent-600 dark:text-accent-400">{completed} done</span>}
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
