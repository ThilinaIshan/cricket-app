import { Link } from 'react-router-dom'
import { SITE_BRANDING, getCopyrightLabel } from '../../config/siteBranding'
import clubLogo from '../../assets/Media (1).jpg'

export default function Footer() {
  const copy = getCopyrightLabel()

  return (
    <footer className="mt-auto border-t border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-8 sm:py-10">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 lg:items-start">
          <div className="flex gap-4 min-w-0">
            <img
              src={clubLogo}
              alt=""
              width={56}
              height={56}
              className="h-14 w-14 object-contain rounded-xl shrink-0 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
            />
            <div className="min-w-0">
              <p className="text-lg font-bold text-gray-900 dark:text-white leading-tight">
                {SITE_BRANDING.appName}
              </p>
              <p className="text-sm font-medium text-primary-600 dark:text-primary-400 mt-0.5">
                {SITE_BRANDING.organization}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 max-w-md leading-relaxed">
                {SITE_BRANDING.tagline}
              </p>
            </div>
          </div>

          <div className="flex-1 lg:text-right lg:max-w-md lg:ml-auto space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
              Identity & contact
            </p>
            {SITE_BRANDING.providerRole && SITE_BRANDING.providerName ? (
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {SITE_BRANDING.providerName}
                <span className="font-normal text-gray-500 dark:text-gray-400">
                  {' · '}{SITE_BRANDING.providerRole}
                </span>
              </p>
            ) : null}
            <p className="text-sm text-gray-800 dark:text-gray-200 font-medium">
              {SITE_BRANDING.identityLine}
            </p>
            {SITE_BRANDING.identitySubline ? (
              <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-line">
                {SITE_BRANDING.identitySubline}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
          <p>{copy}</p>
          <nav className="flex flex-wrap gap-x-4 gap-y-1">
            <Link to="/" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
              Dashboard
            </Link>
            <Link to="/tournaments/new" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
              New tournament
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}
