import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import { computeTournamentLeaderboards, computeTournamentCatchesLeaderboard, computeInningsSummary } from './scorecardCalculators'
import { computeTournamentPointsTable, POINTS_WIN, POINTS_TIE_EACH } from './pointsTable'
import { formatDate, getCaptainForTeam, formatPlayerNameWithCaptain, getTournamentFinalOutcome } from './helpers'
import { SITE_BRANDING, getCopyrightLabel } from '../config/siteBranding'

import clubLogoUrl from '../assets/Media (1).jpg'

/** Reserve space at bottom of each page for branded footer */
const TABLE_MARGIN_BOTTOM_MM = 32

const PRIMARY = [37, 99, 235]
const SLATE = [51, 65, 85]
const MUTED = [120, 120, 120]

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onloadend = () => resolve(r.result)
    r.onerror = reject
    r.readAsDataURL(blob)
  })
}

async function loadClubLogoDataUrl() {
  try {
    const res = await fetch(clubLogoUrl)
    if (!res.ok) return null
    const blob = await res.blob()
    return await blobToDataUrl(blob)
  } catch {
    return null
  }
}

function safeFilename(name) {
  const base = (name || 'tournament_stats').replace(/[\\/:*?"<>|]+/g, '')
  return base.replace(/\s+/g, '_').slice(0, 72) || 'tournament_stats'
}

function drawSectionBar(doc, y, title, pageW, margin) {
  const h = 6.5
  doc.setFillColor(...PRIMARY)
  doc.rect(margin, y, pageW - margin * 2, h, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text(title, margin + 2, y + 4.5)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(30, 30, 30)
  return y + h + 3
}

function nextY(doc, fromY, gap = 6) {
  const ft = doc.lastAutoTable?.finalY
  if (typeof ft === 'number' && !Number.isNaN(ft)) return ft + gap
  return fromY + gap
}

/**
 * Full footer on every page: app & org, page numbers, copyright, tagline, identity (matches site branding).
 */
function drawPdfFooter(doc, branding = SITE_BRANDING) {
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const m = 14
  const n = doc.internal.getNumberOfPages()
  const copy = getCopyrightLabel(branding)

  const yRule = pageH - 26
  const yRow1 = pageH - 22
  const yRow2 = pageH - 16
  const yIdStart = pageH - 11

  for (let i = 1; i <= n; i++) {
    doc.setPage(i)
    doc.setDrawColor(226, 232, 240)
    doc.setLineWidth(0.35)
    doc.line(m, yRule, pageW - m, yRule)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(...SLATE)
    doc.text(`${branding.appName} · ${branding.organization}`, m, yRow1)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(...MUTED)
    doc.text(`Page ${i} of ${n}`, pageW / 2, yRow1, { align: 'center' })
    doc.text(copy, pageW - m, yRow1, { align: 'right' })

    doc.setFontSize(6.5)
    const tagLines = doc.splitTextToSize(branding.tagline, pageW - m * 2)
    doc.text(tagLines, m, yRow2)

    let yBelowId = yIdStart
    if (branding.identityLine) {
      doc.setFont('helvetica', 'italic')
      const idLines = doc.splitTextToSize(branding.identityLine, pageW - m * 2)
      doc.text(idLines, m, yBelowId)
      doc.setFont('helvetica', 'normal')
      yBelowId += idLines.length * 3.2
    }
    if (branding.identitySubline) {
      doc.setFontSize(6.2)
      doc.setTextColor(100, 100, 100)
      const subLines = doc.splitTextToSize(branding.identitySubline, pageW - m * 2)
      doc.text(subLines, m, yBelowId + 1.5)
      doc.setTextColor(...MUTED)
    }
  }
}

function spotlightPlayerDetail(row, tournament) {
  if (!row) return ''
  const tm = tournament.teams?.find((t) => t.id === row.teamId)
  const name = formatPlayerNameWithCaptain(row.playerName, row.playerId, tm)
  return `${name} (${row.teamName})`
}

/** Spotlight table body rows for PDF (exported for QA tests). */
export function buildTournamentSpotlightTableRows(tournament, batting, bowling, catches) {
  const topRuns = batting[0]
  const topWk = bowling[0]
  const topSix = batting.length ? [...batting].sort((a, b) => b.sixes - a.sixes)[0] : null
  const top4 = batting.length ? [...batting].sort((a, b) => b.fours - a.fours)[0] : null
  const topCt = catches[0]
  const finalOut = getTournamentFinalOutcome(tournament)
  const finalRows = []
  if (finalOut?.kind === 'winner') {
    finalRows.push([
      'Tournament champion',
      finalOut.winnerName,
      (finalOut.description || finalOut.match?.name || '').trim() || '—',
    ])
  } else if (finalOut?.kind === 'tie') {
    finalRows.push(['Tournament final', 'Tied', finalOut.description || '—'])
  } else if (finalOut?.kind === 'pending') {
    finalRows.push(['Tournament final', 'Pending', finalOut.match?.name ?? '—'])
  }

  return [
    ...finalRows,
    ['Most runs', topRuns ? String(topRuns.runs) : '—', spotlightPlayerDetail(topRuns, tournament)],
    ['Most wickets', topWk ? String(topWk.wickets) : '—', spotlightPlayerDetail(topWk, tournament)],
    ['Most catches (caught)', topCt ? String(topCt.catches) : '—', spotlightPlayerDetail(topCt, tournament)],
    ['Most sixes', topSix ? String(topSix.sixes) : '—', spotlightPlayerDetail(topSix, tournament)],
    ['Most fours', top4 ? String(top4.fours) : '—', spotlightPlayerDetail(top4, tournament)],
    ['Teams', String(tournament.teams?.length ?? 0), ''],
    ['Matches', String(tournament.matches?.length ?? 0), ''],
    [
      'Completed',
      String(tournament.matches?.filter((m) => m.status === 'completed' && m.result).length ?? 0),
      '',
    ],
  ]
}

function completedMatchRows(tournament) {
  const rows = []
  for (const m of tournament.matches ?? []) {
    if (m.status !== 'completed' || !m.result) continue
    const teamA = tournament.teams.find((t) => t.id === m.teamAId)?.name ?? '?'
    const teamB = tournament.teams.find((t) => t.id === m.teamBId)?.name ?? '?'
    const label = m.name || `${teamA} vs ${teamB}`
    const bits = []
    const bpo = Number(m.ballsPerOver) || 6
    for (const key of ['first', 'second']) {
      const inn = m.innings?.[key]
      if (!inn?.balls?.length) continue
      const s = computeInningsSummary(inn.balls, bpo)
      const who = tournament.teams.find((t) => t.id === inn.battingTeamId)?.name ?? '?'
      bits.push(`${who} ${s.totalRuns}/${s.wickets} (${s.oversString})`)
    }
    for (const key of ['first', 'second']) {
      const inn = m.superOver?.innings?.[key]
      if (!inn?.balls?.length) continue
      const s = computeInningsSummary(inn.balls, bpo)
      const who = tournament.teams.find((t) => t.id === inn.battingTeamId)?.name ?? '?'
      bits.push(`SO ${who} ${s.totalRuns}/${s.wickets} (${s.oversString})`)
    }
    rows.push([label, bits.join(' · '), m.result.description || ''])
  }
  return rows
}

/**
 * Build a multi-section PDF: header with logo, tournament spotlight, points table,
 * batting / bowling / catches leaderboards, and completed match results.
 * @param {object} tournament — full tournament from app state
 */
export async function generateTournamentStatsPdf(tournament) {
  if (!tournament) return

  const { batting, bowling } = computeTournamentLeaderboards(tournament)
  const catches = computeTournamentCatchesLeaderboard(tournament)
  const points = computeTournamentPointsTable(tournament)
  const teamById = Object.fromEntries((tournament.teams ?? []).map((t) => [t.id, t]))

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  const pageW = doc.internal.pageSize.getWidth()
  const margin = 14
  let y = margin

  const logoData = await loadClubLogoDataUrl()

  if (logoData) {
    try {
      doc.addImage(logoData, 'JPEG', margin, y, 22, 22)
    } catch {
      /* ignore bad image */
    }
  }

  const titleX = logoData ? margin + 28 : margin
  doc.setTextColor(...SLATE)
  doc.setFontSize(17)
  doc.setFont('helvetica', 'bold')
  doc.text(tournament.name || 'Tournament', titleX, y + 8)

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...MUTED)
  const meta = [
    tournament.venue ? `Venue: ${tournament.venue}` : null,
    tournament.date ? formatDate(tournament.date) : null,
    tournament.format ? `Format: ${tournament.format}` : null,
    tournament.defaultOversPerInnings != null
      ? `${tournament.defaultOversPerInnings} overs / innings`
      : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const metaLineMm = 4.3
  let headerCursorY
  if (meta) {
    const lines = doc.splitTextToSize(meta, pageW - titleX - margin)
    doc.text(lines, titleX, y + 15)
    headerCursorY = y + 15 + lines.length * metaLineMm + 2
  } else {
    headerCursorY = y + 18
  }

  const finalBanner = getTournamentFinalOutcome(tournament)
  if (finalBanner?.kind === 'winner') {
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(16, 185, 129)
    doc.text(`Champion: ${finalBanner.winnerName}`, titleX, headerCursorY)
    doc.setTextColor(...MUTED)
    doc.setFont('helvetica', 'normal')
    headerCursorY += 6.5
  }

  const generated = new Date().toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...MUTED)
  const genY = headerCursorY + 3
  doc.text(`Generated: ${generated}`, titleX, genY)

  let dividerY = genY + 6
  if (SITE_BRANDING.identityLine) {
    doc.setFontSize(7.5)
    doc.setFont('helvetica', 'italic')
    doc.setTextColor(70, 78, 96)
    const creditW = pageW - titleX - margin
    const creditLines = doc.splitTextToSize(SITE_BRANDING.identityLine, creditW)
    const creditTop = genY + 5
    doc.text(creditLines, titleX, creditTop)
    dividerY = creditTop + creditLines.length * 4 + 5
  }

  const logoBottom = logoData ? y + 22 : y
  y = Math.max(dividerY, logoBottom + 4, 38)
  doc.setDrawColor(220, 228, 235)
  doc.setLineWidth(0.3)
  doc.line(margin, y, pageW - margin, y)
  y += 6

  y = drawSectionBar(doc, y, 'Tournament spotlight', pageW, margin)
  autoTable(doc, {
    startY: y,
    head: [['Stat', 'Value', 'Player / detail']],
    body: buildTournamentSpotlightTableRows(tournament, batting, bowling, catches),
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2, textColor: [40, 40, 40] },
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 22, halign: 'center' } },
    margin: { left: margin, right: margin, bottom: TABLE_MARGIN_BOTTOM_MM },
  })
  y = nextY(doc, y, 8)

  y = drawSectionBar(doc, y, 'Squads — team captains', pageW, margin)
  const squadsBody = (tournament.teams ?? []).map((t) => {
    const cap = getCaptainForTeam(t)
    return [t.name, cap ? cap.name : '—', String(t.players?.length ?? 0)]
  })
  autoTable(doc, {
    startY: y,
    head: [['Team', 'Captain', 'Squad']],
    body: squadsBody.length ? squadsBody : [['—', '—', '0']],
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2, textColor: [40, 40, 40] },
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    margin: { left: margin, right: margin, bottom: TABLE_MARGIN_BOTTOM_MM },
  })
  y = nextY(doc, y, 8)

  y = drawSectionBar(doc, y, `Points table (W=${POINTS_WIN} pts, tie=${POINTS_TIE_EACH} each)`, pageW, margin)
  const ptBody = points.map((r, i) => {
    const tm = teamById[r.teamId]
    const cap = getCaptainForTeam(tm)
    return [
      String(i + 1),
      r.teamName,
      cap ? cap.name : '—',
      String(r.played),
      String(r.won),
      String(r.lost),
      String(r.tied),
      String(r.points),
      r.played === 0 ? '—' : r.nrrDisplay,
    ]
  })
  autoTable(doc, {
    startY: y,
    head: [['#', 'Team', 'Capt', 'P', 'W', 'L', 'T', 'Pts', 'NRR']],
    body: ptBody.length ? ptBody : [['—', 'No data yet', '', '', '', '', '', '', '']],
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 1.8 },
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    margin: { left: margin, right: margin, bottom: TABLE_MARGIN_BOTTOM_MM },
  })
  y = nextY(doc, y, 8)

  y = drawSectionBar(doc, y, 'Batting leaderboard', pageW, margin)
  const batBody = batting.map((r, i) => [
    String(i + 1),
    formatPlayerNameWithCaptain(r.playerName, r.playerId, teamById[r.teamId]),
    r.teamName,
    String(r.innings),
    String(r.runs),
    String(r.highScore),
    String(r.average),
    String(r.strikeRate),
    String(r.fours),
    String(r.sixes),
    String(r.dots),
  ])
  autoTable(doc, {
    startY: y,
    head: [['#', 'Player', 'Team', 'Inn', 'Runs', 'HS', 'Avg', 'SR', '4s', '6s', 'Dots']],
    body: batBody.length ? batBody : [['—', 'No batting data', '', '', '', '', '', '', '', '', '']],
    theme: 'striped',
    styles: { fontSize: 7, cellPadding: 1.5 },
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    margin: { left: margin, right: margin, bottom: TABLE_MARGIN_BOTTOM_MM },
  })
  y = nextY(doc, y, 8)

  y = drawSectionBar(doc, y, 'Bowling leaderboard', pageW, margin)
  const bowlBody = bowling.map((r, i) => [
    String(i + 1),
    formatPlayerNameWithCaptain(r.playerName, r.playerId, teamById[r.teamId]),
    r.teamName,
    String(r.innings),
    r.overs,
    String(r.wickets),
    String(r.runsConceded),
    r.economy,
    r.average,
    r.bestFigures,
    String(r.maidens),
    String(r.wides),
    String(r.noBalls),
  ])
  autoTable(doc, {
    startY: y,
    head: [['#', 'Player', 'Team', 'Inn', 'O', 'W', 'R', 'Econ', 'Avg', 'Best', 'M', 'Wd', 'Nb']],
    body: bowlBody.length ? bowlBody : [['—', 'No bowling data', '', '', '', '', '', '', '', '', '', '', '']],
    theme: 'striped',
    styles: { fontSize: 7, cellPadding: 1.4 },
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    margin: { left: margin, right: margin, bottom: TABLE_MARGIN_BOTTOM_MM },
  })
  y = nextY(doc, y, 8)

  y = drawSectionBar(doc, y, 'Fielding — catches (dismissal type: caught)', pageW, margin)
  const ctBody = catches.map((r, i) => [
    String(i + 1),
    formatPlayerNameWithCaptain(r.playerName, r.playerId, teamById[r.teamId]),
    r.teamName,
    String(r.catches),
  ])
  autoTable(doc, {
    startY: y,
    head: [['#', 'Player', 'Team', 'Catches']],
    body: ctBody.length ? ctBody : [['—', 'No data', '', '']],
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    margin: { left: margin, right: margin, bottom: TABLE_MARGIN_BOTTOM_MM },
  })
  y = nextY(doc, y, 8)

  const cm = completedMatchRows(tournament)
  y = drawSectionBar(doc, y, 'Completed matches', pageW, margin)
  autoTable(doc, {
    startY: y,
    head: [['Match', 'Scores', 'Result']],
    body: cm.length ? cm : [['—', '', 'No completed matches yet']],
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 42 }, 1: { cellWidth: 72 } },
    margin: { left: margin, right: margin, bottom: TABLE_MARGIN_BOTTOM_MM },
  })

  doc.setFontSize(7)
  doc.setTextColor(...MUTED)
  const noteY = (doc.lastAutoTable?.finalY ?? y) + 6
  const methodology = 'NRR uses legal balls only for overs. Points count only completed matches with a result.'
  doc.text(doc.splitTextToSize(methodology, pageW - margin * 2), margin, noteY)

  drawPdfFooter(doc, SITE_BRANDING)

  const fname = `${safeFilename(tournament.name)}_stats_${new Date().toISOString().slice(0, 10)}.pdf`
  doc.save(fname)
}
