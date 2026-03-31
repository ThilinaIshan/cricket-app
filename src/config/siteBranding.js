/**
 * Site & PDF identity — edit values below for your name, club, and contact details.
 * Used by the web footer and tournament PDF reports.
 */
export const SITE_BRANDING = {
  appName: 'Cricket Scorer',
  organization: 'Titanz Cricket Club',
  tagline: 'Live tournament scoring, scorecards, points tables & player statistics.',

  /** Shorter labels for PDF spotlight / tables */
  providerName: 'Thilina Ishan',
  providerRole: 'IT solution provider',

  /** Main identity line — site footer, PDF cover, PDF footers */
  identityLine:
    'IT solution by Thilina Ishan — digital scoring, reporting & platform support for Titanz Cricket Club.',

  /** Optional: email, phone, city, or website (shown under identityLine where supported) */
  identitySubline: '',

  /** First year to show in © range; current year is added automatically if later */
  copyrightStartYear: 2026,
}

export function getCopyrightLabel(branding = SITE_BRANDING) {
  const y = new Date().getFullYear()
  const start = branding.copyrightStartYear ?? y
  if (start >= y) return `© ${y} ${branding.organization}`
  return `© ${start}–${y} ${branding.organization}`
}
