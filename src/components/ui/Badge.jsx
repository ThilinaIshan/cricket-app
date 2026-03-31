const variants = {
  upcoming: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
  innings1: 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300',
  innings2: 'bg-warning-100 text-warning-700 dark:bg-warning-900/40 dark:text-warning-400',
  super_over: 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-300',
  so_innings1: 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-300',
  so_innings2: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-300',
  completed: 'bg-accent-100 text-accent-700 dark:bg-accent-900/40 dark:text-accent-400',
  league: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  knockout: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  live: 'bg-danger-100 text-danger-600 dark:bg-danger-900/40 dark:text-danger-400',
}

const labels = {
  upcoming: 'Upcoming',
  innings1: 'Live - 1st Inn',
  innings2: 'Live - 2nd Inn',
  super_over: 'Super over — setup',
  so_innings1: 'Super over (1/2)',
  so_innings2: 'Super over (2/2)',
  completed: 'Completed',
  league: 'League',
  knockout: 'Knockout',
  live: '● Live',
}

export default function Badge({ status, children, className = '' }) {
  const v = variants[status] ?? 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${v} ${className}`}>
      {children ?? labels[status] ?? status}
    </span>
  )
}
