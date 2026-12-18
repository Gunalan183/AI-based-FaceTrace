import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import {
  Activity, BarChart3, Bell, CalendarDays, CheckCircle2, ChevronDown,
  Clock3, Database, Download, FileImage, FileJson, FileSpreadsheet, FileText,
  GitCompareArrows, Inbox, ListChecks, Loader2, Mail, Save, ScrollText, Search,
  Send, Settings, ShieldCheck, Sparkles, TrendingUp, UserCheck, Users, XCircle,
} from 'lucide-react'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Pagination } from '../../components/ui/Pagination'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { useToast } from '../../components/ui/Toaster'
import { api } from '../../services/api'
import { errMsg } from '../../utils/errors'


interface AdminAnalytics {
  monthly_missing_persons: { month: string; count: number }[]
  monthly_found_reports: { month: string; count: number }[]
  monthly_matches: { month: string; count: number }[]
  monthly_decisions: { month: string; approved: number; rejected: number }[]
  match_status_distribution: Record<string, number>
  rejection_reason_distribution: Record<string, number>
  image_quality_issues: Record<string, number>
  similarity_distribution: { range: string; count: number }[]
}

interface AdminNotification {
  id: number
  title: string
  message: string
  type: string
  read: boolean
  created_at: string
}

interface AdminActivityLog {
  id: number
  user_id: number | null
  action: string
  entity: string
  entity_id: string | null
  created_at: string
}

interface MonthlyRow {
  month: string
  registrations: number
  reports: number
  matches: number
  approved: number
  rejected: number
}

const RANGE_OPTIONS = [
  { value: '1m', label: 'Last month', months: 1 },
  { value: '3m', label: 'Last 3 months', months: 3 },
  { value: '6m', label: 'Last 6 months', months: 6 },
  { value: '12m', label: 'Last 12 months', months: 12 },
  { value: 'all', label: 'All time', months: null },
] as const

const DATASETS = [
  { value: 'users', label: 'Users', description: 'Accounts, roles, and status' },
  { value: 'missing-persons', label: 'Missing persons', description: 'Case registrations' },
  { value: 'found-reports', label: 'Found reports', description: 'Volunteer submissions' },
  { value: 'matches', label: 'Match results', description: 'AI matching records' },
  { value: 'activity-logs', label: 'Activity logs', description: 'Administrative audit trail' },
]

const STATUS_COLORS: Record<string, string> = {
  Approved: '#10b981',
  'Potential Match': '#8b5cf6',
  'Pending Verification': '#f59e0b',
  'Under Review': '#0ea5e9',
  Rejected: '#f43f5e',
  'No Match': '#64748b',
  Processing: '#2563eb',
}

const DISTRIBUTION_COLORS = ['#2563eb', '#7c3aed', '#d97706', '#dc2626', '#0891b2', '#65a30d', '#db2777', '#0f172a']

const KPI_TONES = {
  blue: 'bg-blue-50 text-blue-600',
  violet: 'bg-violet-50 text-violet-600',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
  purple: 'bg-purple-50 text-purple-600',
  cyan: 'bg-cyan-50 text-cyan-600',
} as const

const KPI_BARS = {
  blue: 'bg-blue-500',
  violet: 'bg-violet-500',
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
  purple: 'bg-purple-500',
  cyan: 'bg-cyan-500',
} as const

function useAnalytics() {
  const [a, setA] = useState<AdminAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    api.get<AdminAnalytics>('/admin/analytics')
      .then((r) => setA(r.data))
      .catch(() => setError('Unable to load analytics. Check your connection and try again.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])
  return { a, loading, error, reload: load }
}

function mergeMonthlyRows(a: AdminAnalytics): MonthlyRow[] {
  const months = new Map<string, MonthlyRow>()
  const ensure = (month: string) => {
    let row = months.get(month)
    if (!row) {
      row = { month, registrations: 0, reports: 0, matches: 0, approved: 0, rejected: 0 }
      months.set(month, row)
    }
    return row
  }

  a.monthly_missing_persons.forEach((p) => { ensure(p.month).registrations += p.count })
  a.monthly_found_reports.forEach((p) => { ensure(p.month).reports += p.count })
  a.monthly_matches.forEach((p) => { ensure(p.month).matches += p.count })
  a.monthly_decisions.forEach((p) => {
    const row = ensure(p.month)
    row.approved += p.approved
    row.rejected += p.rejected
  })

  return [...months.values()].sort((x, y) => x.month.localeCompare(y.month))
}

function toDistribution(record: Record<string, number>) {
  return Object.entries(record)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
}

function formatMonth(month: string) {
  const [year, monthNumber] = month.split('-').map(Number)
  if (!year || !monthNumber) return month
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

function csvEscape(value: unknown) {
  const text = value == null ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function rowsToCsv(rows: Record<string, unknown>[]) {
  const headers = rows.length ? Object.keys(rows[0]) : []
  return '\uFEFF' + [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(',')),
  ].join('\r\n')
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function downloadTextFile(filename: string, content: string, type: string) {
  downloadBlob(new Blob([content], { type }), filename)
}

function KpiCard({
  label, value, hint, icon: Icon, chipClass, barClass, width, delayMs,
}: {
  label: string
  value: number
  hint: string
  icon: ComponentType<{ size?: number; className?: string }>
  chipClass: string
  barClass: string
  width: number
  delayMs: number
}) {
  return (
    <div
      className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 animate-fade-up"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{label}</p>
          <p className="font-display text-3xl font-bold text-navy mt-2">{value.toLocaleString()}</p>
          <p className="text-xs text-slate-500 mt-1 truncate">{hint}</p>
        </div>
        <span className={`p-2.5 rounded-xl shrink-0 transition-transform group-hover:scale-105 ${chipClass}`}>
          <Icon size={20} />
        </span>
      </div>
      <div className="mt-4 h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${barClass}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  )
}

function ChartEmptyState({ icon: Icon, title, description }: {
  icon: ComponentType<{ size?: number; className?: string }>
  title: string
  description: string
}) {
  return (
    <div className="h-full min-h-56 flex flex-col items-center justify-center text-center px-6">
      <div className="p-4 rounded-2xl bg-slate-50 text-slate-300 mb-3">
        <Icon size={30} />
      </div>
      <p className="font-display font-semibold text-navy">{title}</p>
      <p className="text-sm text-slate-500 mt-1 max-w-xs">{description}</p>
    </div>
  )
}

function ExportMenuItem({ icon: Icon, title, description, onClick, disabled }: {
  icon: ComponentType<{ size?: number; className?: string }>
  title: string
  description: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-transparent transition-colors"
    >
      <span className="p-2 rounded-lg bg-blue-50 text-blue-600 shrink-0">
        <Icon size={16} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-navy truncate">{title}</span>
        <span className="block text-xs text-slate-500 truncate">{description}</span>
      </span>
    </button>
  )
}

export function AnalyticsReportsPage() {
  const { a, loading, error, reload } = useAnalytics()
  const toast = useToast()
  const [range, setRange] = useState('12m')
  const [exportMenuOpen, setExportMenuOpen] = useState(false)
  const [exporting, setExporting] = useState<string | null>(null)
  const exportMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!exportMenuOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExportMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [exportMenuOpen])

  if (loading) return <LoadingSpinner label="Loading analytics…" />

  if (error || !a) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 max-w-md text-center">
          <div className="mx-auto p-4 rounded-2xl bg-rose-50 text-rose-500 w-fit mb-4">
            <Activity size={30} />
          </div>
          <h2 className="font-display text-xl font-bold text-navy">Analytics unavailable</h2>
          <p className="text-sm text-slate-500 mt-2">{error ?? 'No analytics data returned by the server.'}</p>
          <button
            onClick={reload}
            className="mt-5 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
          >
            <Activity size={16} /> Retry
          </button>
        </div>
      </div>
    )
  }

  const analytics = a
  const rangeOption = RANGE_OPTIONS.find((option) => option.value === range) ?? RANGE_OPTIONS[3]
  const monthlyRows = mergeMonthlyRows(analytics)
  const visibleRows = rangeOption.months === null ? monthlyRows : monthlyRows.slice(-rangeOption.months)

  const totals = monthlyRows.reduce((acc, row) => ({
    registrations: acc.registrations + row.registrations,
    reports: acc.reports + row.reports,
    matches: acc.matches + row.matches,
    approved: acc.approved + row.approved,
    rejected: acc.rejected + row.rejected,
  }), { registrations: 0, reports: 0, matches: 0, approved: 0, rejected: 0 })

  const totalDecisions = totals.approved + totals.rejected
  const approvalRate = totalDecisions ? Math.round((totals.approved / totalDecisions) * 100) : null
  const pendingReview = Object.entries(analytics.match_status_distribution)
    .filter(([status]) => ['Processing', 'Potential Match', 'Pending Verification', 'Under Review'].includes(status))
    .reduce((sum, [, count]) => sum + count, 0)
  const totalFeedback = Object.values(analytics.rejection_reason_distribution).reduce((sum, count) => sum + count, 0)
  const totalQualityIssues = Object.values(analytics.image_quality_issues).reduce((sum, count) => sum + count, 0)
  const totalSimilarity = analytics.similarity_distribution.reduce((sum, bucket) => sum + bucket.count, 0)

  const activityData = visibleRows.map((row) => ({
    month: row.month,
    label: formatMonth(row.month),
    registrations: row.registrations,
    reports: row.reports,
    matches: row.matches,
  }))
  const decisionData = visibleRows.map((row) => ({
    month: row.month,
    label: formatMonth(row.month),
    approved: row.approved,
    rejected: row.rejected,
  }))
  const statusData = toDistribution(analytics.match_status_distribution).map((item, index) => ({
    ...item,
    color: STATUS_COLORS[item.name] ?? DISTRIBUTION_COLORS[index % DISTRIBUTION_COLORS.length],
  }))
  const reasonData = toDistribution(analytics.rejection_reason_distribution)
  const qualityData = toDistribution(analytics.image_quality_issues)

  const kpis = [
    { label: 'Missing persons', value: totals.registrations, hint: 'Registered cases', icon: Users, tone: 'blue' as const },
    { label: 'Found reports', value: totals.reports, hint: 'Volunteer submissions', icon: GitCompareArrows, tone: 'amber' as const },
    { label: 'AI matches', value: totals.matches, hint: 'Generated candidates', icon: Sparkles, tone: 'violet' as const },
    { label: 'Decisions', value: totalDecisions, hint: approvalRate === null ? 'No decisions yet' : `${approvalRate}% approval rate`, icon: CheckCircle2, tone: 'emerald' as const },
    { label: 'Pending review', value: pendingReview, hint: 'Awaiting verification', icon: Clock3, tone: 'amber' as const },
    { label: 'Rejection reasons', value: totalFeedback, hint: 'Family feedback records', icon: XCircle, tone: 'rose' as const },
    { label: 'Quality flags', value: totalQualityIssues, hint: 'Image warnings', icon: FileImage, tone: 'purple' as const },
    { label: 'Similarity samples', value: totalSimilarity, hint: 'Scored candidates', icon: TrendingUp, tone: 'cyan' as const },
  ]
  const maxKpi = Math.max(1, ...kpis.map((kpi) => kpi.value))

  const hasActivity = activityData.some((row) => row.registrations + row.reports + row.matches > 0)
  const hasDecisions = decisionData.some((row) => row.approved + row.rejected > 0)

  const downloadSummaryCsv = () => {
    const rows = visibleRows.map((row) => ({
      Month: row.month,
      Registrations: row.registrations,
      'Found Reports': row.reports,
      Matches: row.matches,
      Approved: row.approved,
      Rejected: row.rejected,
    }))
    downloadTextFile(
      `facetrace-analytics-${range}-summary.csv`,
      rowsToCsv(rows),
      'text/csv;charset=utf-8',
    )
  }

  const downloadSummaryJson = () => {
    const payload = {
      generated_at: new Date().toISOString(),
      range: rangeOption.label,
      totals,
      monthly_rows: visibleRows,
      match_status_distribution: analytics.match_status_distribution,
      rejection_reason_distribution: analytics.rejection_reason_distribution,
      image_quality_issues: analytics.image_quality_issues,
      similarity_distribution: analytics.similarity_distribution,
    }
    downloadTextFile(
      `facetrace-analytics-${range}-summary.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    )
  }

  const downloadSummaryPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const margin = 42
    const generatedAt = new Date().toLocaleString()

    doc.setFillColor(15, 23, 42)
    doc.rect(0, 0, pageWidth, 86, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(20)
    doc.text('FaceTrace Analytics Report', margin, 38)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(148, 163, 184)
    doc.text(`Generated ${generatedAt}  ·  ${rangeOption.label}`, margin, 60)

    let y = 116
    const addSection = (title: string, head: string[], body: (string | number)[][]) => {
      if (y > pageHeight - 130) {
        doc.addPage()
        y = 54
      }
      doc.setTextColor(15, 23, 42)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(12)
      doc.text(title, margin, y)
      y += 14
      autoTable(doc, {
        startY: y,
        head: [head],
        body,
        theme: 'grid',
        margin: { left: margin, right: margin, bottom: 36 },
        styles: {
          fontSize: 8.5,
          cellPadding: 5,
          textColor: [51, 65, 85],
          lineColor: [226, 232, 240],
          lineWidth: 0.5,
        },
        headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        tableWidth: 'auto',
      })
      const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY
      y = (finalY ?? y + 90) + 26
    }

    addSection('Report summary', ['Metric', 'Value'], [
      ['Reporting window', rangeOption.label],
      ['Generated at', generatedAt],
      ['Missing persons registered', totals.registrations],
      ['Found reports', totals.reports],
      ['AI matches', totals.matches],
      ['Approved decisions', totals.approved],
      ['Rejected decisions', totals.rejected],
      ['Pending review matches', pendingReview],
    ])

    addSection(
      'Monthly performance',
      ['Month', 'Registrations', 'Found Reports', 'Matches', 'Approved', 'Rejected'],
      visibleRows.length
        ? visibleRows.map((row) => [row.month, row.registrations, row.reports, row.matches, row.approved, row.rejected])
        : [['No monthly activity in this range', '', '', '', '', '']],
    )

    if (statusData.length) {
      addSection('Match status distribution', ['Status', 'Matches'], statusData.map((item) => [item.name, item.value]))
    }
    if (reasonData.length) {
      addSection('Rejection reasons', ['Reason', 'Count'], reasonData.slice(0, 12).map((item) => [item.name, item.value]))
    }
    if (qualityData.length) {
      addSection('Image quality issues', ['Issue', 'Count'], qualityData.map((item) => [item.name, item.value]))
    }
    if (analytics.similarity_distribution.length) {
      addSection('Similarity distribution', ['Range', 'Candidates'], analytics.similarity_distribution.map((item) => [item.range, item.count]))
    }

    const totalPages = doc.getNumberOfPages()
    for (let page = 1; page <= totalPages; page += 1) {
      doc.setPage(page)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(148, 163, 184)
      doc.text(`FaceTrace Analytics Report · Page ${page} of ${totalPages}`, margin, pageHeight - 22)
    }
    doc.save(`facetrace-analytics-${range}.pdf`)
  }

  const exportDatasetCsv = async (dataset: string) => {
    const res = await api.get<Blob>(`/admin/export/${dataset}`, { responseType: 'blob' })
    const blob = res.data instanceof Blob ? res.data : new Blob([res.data], { type: 'text/csv' })
    downloadBlob(blob, `facetrace-${dataset}.csv`)
    toast(`${dataset.replace(/-/g, ' ')} CSV exported`, 'success')
  }

  const handleExport = async (kind: string) => {
    setExportMenuOpen(false)
    setExporting(kind)
    try {
      if (kind === 'summary-csv') downloadSummaryCsv()
      else if (kind === 'summary-json') downloadSummaryJson()
      else if (kind === 'summary-pdf') downloadSummaryPdf()
      else if (kind.startsWith('dataset:')) await exportDatasetCsv(kind.slice(8))
    } catch {
      toast('Export failed. Please try again.', 'error')
    } finally {
      setExporting(null)
    }
  }

  const exportingLabel = exporting?.startsWith('dataset:') ? exporting.slice(8).replace(/-/g, ' ') : exporting

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-20 -right-16 w-64 h-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-blue-200 text-[11px] font-semibold px-2.5 py-1 rounded-full mb-3">
              <Sparkles size={11} /> Reports & Insights
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl">Analytics & Reporting</h2>
            <p className="text-slate-300 text-sm mt-2">
              {totals.registrations.toLocaleString()} registrations · {totals.matches.toLocaleString()} AI matches · {visibleRows.length} periods in {rangeOption.label.toLowerCase()}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <CalendarDays size={15} className="text-slate-400" />
              <span className="sr-only">Reporting window</span>
              <select
                value={range}
                onChange={(event) => setRange(event.target.value)}
                className="appearance-none bg-white/10 border border-white/15 text-white text-sm font-medium rounded-xl px-3 py-2.5 pr-8 focus:outline-none focus:ring-2 focus:ring-blue-400/40 cursor-pointer"
              >
                {RANGE_OPTIONS.map((option) => <option key={option.value} value={option.value} className="text-navy">{option.label}</option>)}
              </select>
            </label>

            <div ref={exportMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setExportMenuOpen((open) => !open)}
                disabled={exporting !== null}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg shadow-blue-950/30 transition-all hover:-translate-y-0.5"
              >
                {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                {exporting ? `Exporting ${exportingLabel ?? 'data'}` : 'Export data'}
                <ChevronDown size={15} className={`transition-transform ${exportMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-2 w-[21rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden z-30">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-sm font-bold text-navy">Export analytics</p>
                    <p className="text-xs text-slate-500 mt-0.5">Summary exports use the selected reporting window.</p>
                  </div>
                  <div className="p-2">
                    <p className="px-2 pb-1 pt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">Report formats</p>
                    <ExportMenuItem icon={FileSpreadsheet} title="CSV summary" description={`Monthly rows · ${rangeOption.label}`} onClick={() => void handleExport('summary-csv')} disabled={exporting !== null} />
                    <ExportMenuItem icon={FileJson} title="JSON summary" description="Complete analytics payload" onClick={() => void handleExport('summary-json')} disabled={exporting !== null} />
                    <ExportMenuItem icon={FileText} title="PDF report" description="Printable tables and totals" onClick={() => void handleExport('summary-pdf')} disabled={exporting !== null} />
                    <div className="my-2 border-t border-slate-100" />
                    <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">Raw datasets · CSV</p>
                    {DATASETS.map((dataset) => (
                      <ExportMenuItem
                        key={dataset.value}
                        icon={Database}
                        title={dataset.label}
                        description={dataset.description}
                        onClick={() => void handleExport(`dataset:${dataset.value}`)}
                        disabled={exporting !== null}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi, index) => (
          <KpiCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            hint={kpi.hint}
            icon={kpi.icon}
            chipClass={KPI_TONES[kpi.tone]}
            barClass={KPI_BARS[kpi.tone]}
            width={Math.min((kpi.value / maxKpi) * 100, 100)}
            delayMs={index * 45}
          />
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up overflow-hidden" style={{ animationDelay: '220ms' }}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-navy">Monthly activity</h3>
              <p className="text-xs text-slate-400 mt-0.5">Registrations, found reports, and AI matches over time</p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Registrations</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-800" /> Found reports</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Matches</span>
            </div>
          </div>
          <div className="h-80 mt-5">
            {hasActivity ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="activityRegistrations" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="activityReports" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0f172a" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#0f172a" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="activityMatches" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d97706" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#d97706" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} allowDecimals={false} width={42} />
                  <Tooltip
                    contentStyle={{ borderRadius: 14, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 12px 30px rgba(15,23,42,0.10)' }}
                    cursor={{ stroke: '#94a3b8', strokeDasharray: '4 4' }}
                  />
                  <Area type="monotone" dataKey="registrations" name="Registrations" stroke="#2563eb" strokeWidth={2.5} fill="url(#activityRegistrations)" />
                  <Area type="monotone" dataKey="reports" name="Found Reports" stroke="#0f172a" strokeWidth={2.5} fill="url(#activityReports)" />
                  <Area type="monotone" dataKey="matches" name="Matches" stroke="#d97706" strokeWidth={2.5} fill="url(#activityMatches)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyState icon={BarChart3} title="No monthly activity" description="Activity will appear here once cases, reports, or matches are recorded." />
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up overflow-hidden" style={{ animationDelay: '270ms' }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-navy">Decision trend</h3>
              <p className="text-xs text-slate-400 mt-0.5">Family approvals vs rejections</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">{totalDecisions} total</span>
          </div>
          <div className="h-80 mt-5">
            {hasDecisions ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={decisionData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} allowDecimals={false} width={42} />
                  <Tooltip
                    contentStyle={{ borderRadius: 14, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 12px 30px rgba(15,23,42,0.10)' }}
                    cursor={{ fill: 'rgba(37,99,235,0.05)' }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="approved" name="Approved" stackId="decisions" fill="#16a34a" />
                  <Bar dataKey="rejected" name="Rejected" stackId="decisions" fill="#dc2626" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyState icon={ListChecks} title="No decisions yet" description="Approved and rejected match decisions will appear here." />
            )}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up overflow-hidden" style={{ animationDelay: '320ms' }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-navy">Match status</h3>
              <p className="text-xs text-slate-400 mt-0.5">Current AI result distribution</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">{totals.matches} matches</span>
          </div>
          <div className="mt-5 flex flex-col items-center gap-5">
            <div className="h-52 w-52">
              {statusData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={3} strokeWidth={0}>
                      {statusData.map((item) => <Cell key={item.name} fill={item.color} />)}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [`${value ?? 0} match${value === 1 ? '' : 'es'}`, String(name)]}
                      contentStyle={{ borderRadius: 14, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyState icon={GitCompareArrows} title="No matches" description="Match status distribution will appear after AI processing." />
              )}
            </div>
            <div className="w-full grid grid-cols-1 gap-2">
              {statusData.slice(0, 6).map((item) => (
                <div key={item.name} className="flex items-center gap-2.5 text-sm">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="flex-1 truncate text-slate-600">{item.name}</span>
                  <span className="font-semibold text-navy">{item.value}</span>
                </div>
              ))}
              {statusData.length > 6 && <p className="text-xs text-slate-400">+{statusData.length - 6} more statuses</p>}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up overflow-hidden" style={{ animationDelay: '370ms' }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-navy">Rejection reasons</h3>
              <p className="text-xs text-slate-400 mt-0.5">Most frequent family feedback</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">{totalFeedback} records</span>
          </div>
          <div className="h-80 mt-5">
            {reasonData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reasonData.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 18, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} width={126} />
                  <Tooltip
                    contentStyle={{ borderRadius: 14, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 12px 30px rgba(15,23,42,0.10)' }}
                    cursor={{ fill: 'rgba(220,38,38,0.05)' }}
                  />
                  <Bar dataKey="value" name="Rejections" fill="#dc2626" radius={[0, 6, 6, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyState icon={XCircle} title="No rejection feedback" description="Reasons submitted by families will appear here." />
            )}
          </div>
          {reasonData.length > 8 && <p className="text-xs text-slate-400 mt-2">Showing top 8 of {reasonData.length} reasons.</p>}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up overflow-hidden" style={{ animationDelay: '420ms' }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-navy">Similarity distribution</h3>
              <p className="text-xs text-slate-400 mt-0.5">Candidate confidence buckets</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">{totalSimilarity} samples</span>
          </div>
          <div className="h-80 mt-5">
            {analytics.similarity_distribution.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.similarity_distribution} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} allowDecimals={false} width={42} />
                  <Tooltip
                    contentStyle={{ borderRadius: 14, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 12px 30px rgba(15,23,42,0.10)' }}
                    cursor={{ fill: 'rgba(124,58,237,0.05)' }}
                  />
                  <Bar dataKey="count" name="Candidates" fill="#7c3aed" radius={[5, 5, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyState icon={TrendingUp} title="No similarity data" description="Scored match candidates will appear after processing." />
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '470ms' }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-navy">Image quality issues</h3>
              <p className="text-xs text-slate-400 mt-0.5">Warnings attached to match candidates</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">{totalQualityIssues} flags</span>
          </div>
          <div className="mt-5 space-y-4">
            {qualityData.length ? qualityData.slice(0, 7).map((item) => {
              const pct = totalQualityIssues ? Math.round((item.value / totalQualityIssues) * 100) : 0
              return (
                <div key={item.name}>
                  <div className="flex items-center justify-between gap-3 text-sm mb-1.5">
                    <span className="text-slate-600 truncate">{item.name}</span>
                    <span className="font-semibold text-navy shrink-0">{item.value} · {pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            }) : (
              <ChartEmptyState icon={FileImage} title="No quality warnings" description="Image quality issues will appear when flagged by the matcher." />
            )}
            {qualityData.length > 7 && <p className="text-xs text-slate-400">Showing top 7 of {qualityData.length} issues.</p>}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '520ms' }}>
          <div className="px-5 sm:px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-navy">Monthly performance</h3>
              <p className="text-xs text-slate-400 mt-0.5">Detailed counts for the selected reporting window</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">{visibleRows.length} periods</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">
                  <th className="px-5 sm:px-6 py-3">Month</th>
                  <th className="px-4 py-3 text-right">Registrations</th>
                  <th className="px-4 py-3 text-right">Found reports</th>
                  <th className="px-4 py-3 text-right">Matches</th>
                  <th className="px-4 py-3 text-right">Approved</th>
                  <th className="px-5 sm:px-6 py-3 text-right">Rejected</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.length ? visibleRows.map((row) => (
                  <tr key={row.month} className="border-t border-slate-100 hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 sm:px-6 py-3.5 font-semibold text-navy">{formatMonth(row.month)}</td>
                    <td className="px-4 py-3.5 text-right text-slate-600">{row.registrations.toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-right text-slate-600">{row.reports.toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-right text-slate-600">{row.matches.toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-right font-semibold text-emerald-700">{row.approved.toLocaleString()}</td>
                    <td className="px-5 sm:px-6 py-3.5 text-right font-semibold text-rose-700">{row.rejected.toLocaleString()}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-14 text-center">
                      <BarChart3 size={30} className="mx-auto text-slate-300 mb-3" />
                      <p className="font-display font-semibold text-navy">No monthly data</p>
                      <p className="text-sm text-slate-500 mt-1">Try selecting a wider reporting window.</p>
                    </td>
                  </tr>
                )}
              </tbody>
              {visibleRows.length > 0 && (
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50/80 font-semibold text-navy">
                    <td className="px-5 sm:px-6 py-3.5">Total</td>
                    <td className="px-4 py-3.5 text-right">{visibleRows.reduce((sum, row) => sum + row.registrations, 0).toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-right">{visibleRows.reduce((sum, row) => sum + row.reports, 0).toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-right">{visibleRows.reduce((sum, row) => sum + row.matches, 0).toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-right text-emerald-700">{visibleRows.reduce((sum, row) => sum + row.approved, 0).toLocaleString()}</td>
                    <td className="px-5 sm:px-6 py-3.5 text-right text-rose-700">{visibleRows.reduce((sum, row) => sum + row.rejected, 0).toLocaleString()}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

const NOTIFICATION_PAGE_SIZE = 10

const AUDIENCE_OPTIONS = [
  { value: 'all', label: 'All users', description: 'Every registered account receives this notification.', icon: Users },
  { value: 'families', label: 'Families only', description: 'Only family accounts receive this notification.', icon: Users },
  { value: 'volunteers', label: 'Volunteers only', description: 'Only authorised volunteer accounts receive this notification.', icon: UserCheck },
  { value: 'pending_volunteers', label: 'Pending volunteers', description: 'Only volunteers awaiting approval receive this notification.', icon: Clock3 },
]

function notificationTypeMeta(type: string): {
  label: string
  chipClass: string
  icon: ComponentType<{ size?: number; className?: string }>
} {
  const normalized = type.toLowerCase()
  const fallbackLabel = type ? type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ') : 'System'
  if (normalized === 'match') {
    return { label: 'Match', chipClass: 'bg-violet-50 text-violet-700 ring-violet-100', icon: GitCompareArrows }
  }
  if (normalized === 'verification') {
    return { label: 'Verification', chipClass: 'bg-blue-50 text-blue-700 ring-blue-100', icon: ShieldCheck }
  }
  if (normalized === 'account') {
    return { label: 'Account', chipClass: 'bg-emerald-50 text-emerald-700 ring-emerald-100', icon: UserCheck }
  }
  if (normalized === 'broadcast' || normalized === 'system') {
    return { label: normalized === 'broadcast' ? 'Broadcast' : 'System', chipClass: 'bg-slate-100 text-slate-700 ring-slate-200', icon: Mail }
  }
  return { label: fallbackLabel, chipClass: 'bg-slate-100 text-slate-700 ring-slate-200', icon: Mail }
}

function formatNotificationDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function NotificationsManagementPage() {
  const [rows, setRows] = useState<AdminNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'read' | 'unread'>('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState({ audience: 'all', title: '', message: '' })
  const [sending, setSending] = useState(false)
  const toast = useToast()

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    api.get<AdminNotification[]>('/admin/notifications', { params: { limit: 200 } })
      .then((r) => setRows(r.data))
      .catch((e) => setError(errMsg(e, 'Unable to load notifications.')))
      .finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  const types = Array.from(new Set(rows.map((n) => n.type).filter(Boolean))).sort()
  const filtered = rows.filter((n) => {
    const matchesQuery = [n.title, n.message, n.type].join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'read' ? n.read : !n.read)
    const matchesType = typeFilter === 'all' || n.type === typeFilter
    return matchesQuery && matchesStatus && matchesType
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / NOTIFICATION_PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * NOTIFICATION_PAGE_SIZE, safePage * NOTIFICATION_PAGE_SIZE)

  const unreadCount = rows.filter((n) => !n.read).length
  const readCount = rows.length - unreadCount
  const audienceOption = AUDIENCE_OPTIONS.find((option) => option.value === form.audience) ?? AUDIENCE_OPTIONS[0]
  const AudienceIcon = audienceOption.icon
  const canSend = !sending && form.title.trim().length > 0 && form.message.trim().length > 0
  const notificationMax = Math.max(1, rows.length, unreadCount, readCount, types.length)

  const columns: Column<AdminNotification>[] = [
    {
      key: 'notification',
      header: 'Notification',
      className: 'min-w-[300px]',
      render: (n) => {
        const meta = notificationTypeMeta(n.type)
        const TypeIcon = meta.icon
        return (
          <div className="flex items-start gap-3">
            <span className={`mt-0.5 p-2 rounded-xl ring-1 shrink-0 ${meta.chipClass}`}>
              <TypeIcon size={16} />
            </span>
            <div className="min-w-0">
              <p className={`text-sm ${n.read ? 'text-slate-700' : 'font-semibold text-navy'}`}>{n.title}</p>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{n.message}</p>
            </div>
          </div>
        )
      },
    },
    {
      key: 'type',
      header: 'Type',
      render: (n) => {
        const meta = notificationTypeMeta(n.type)
        const TypeIcon = meta.icon
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 whitespace-nowrap ${meta.chipClass}`}>
            <TypeIcon size={12} />
            {meta.label}
          </span>
        )
      },
    },
    {
      key: 'created_at',
      header: 'Sent',
      className: 'whitespace-nowrap',
      render: (n) => (
        <div>
          <p className="text-sm text-slate-700">{formatNotificationDate(n.created_at)}</p>
          <p className="text-xs text-slate-400 mt-0.5">Record #{n.id}</p>
        </div>
      ),
    },
    {
      key: 'read',
      header: 'Status',
      className: 'whitespace-nowrap',
      render: (n) => n.read ? (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 ring-1 ring-slate-200">
          <CheckCircle2 size={12} /> Read
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 ring-1 ring-blue-100">
          <Bell size={12} /> Unread
        </span>
      ),
    },
  ]

  const send = async () => {
    setSending(true)
    try {
      const { data } = await api.post<{ recipients: number }>('/admin/notifications/broadcast', {
        audience: form.audience,
        title: form.title.trim(),
        message: form.message.trim(),
      })
      toast(`Notification sent to ${data.recipients} recipient(s)`, 'success')
      setForm({ audience: 'all', title: '', message: '' })
      load()
    } catch (e) {
      toast(errMsg(e, 'Failed to send notification.'), 'error')
    } finally {
      setSending(false)
    }
  }

  const kpis = [
    { label: 'Notifications', value: rows.length, hint: 'Latest records loaded', icon: Inbox, tone: 'blue' as const },
    { label: 'Unread', value: unreadCount, hint: 'Awaiting recipient attention', icon: Bell, tone: 'amber' as const },
    { label: 'Read', value: readCount, hint: 'Opened by recipients', icon: CheckCircle2, tone: 'emerald' as const },
    { label: 'Types', value: types.length, hint: 'Distinct categories', icon: Mail, tone: 'violet' as const },
  ]

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-indigo-800 to-slate-950 text-white p-6 sm:p-8 animate-fade-up">
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-20 -right-16 w-64 h-64 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 text-cyan-200 text-[11px] font-semibold px-2.5 py-1 rounded-full mb-3">
            <Sparkles size={11} /> Communication Hub
          </span>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">Notifications</h2>
          <p className="text-blue-100/80 text-sm mt-2 max-w-2xl">
            Broadcast important updates and review notification delivery across the platform.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi, index) => (
          <KpiCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            hint={kpi.hint}
            icon={kpi.icon}
            chipClass={KPI_TONES[kpi.tone]}
            barClass={KPI_BARS[kpi.tone]}
            width={Math.min((kpi.value / notificationMax) * 100, 100)}
            delayMs={index * 45}
          />
        ))}
      </div>

      <div className="grid xl:grid-cols-[380px_1fr] gap-6 items-start">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 animate-fade-up xl:sticky xl:top-24">
          <div className="flex items-start gap-3">
            <span className="p-3 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/20">
              <Send size={19} />
            </span>
            <div>
              <h3 className="font-display font-semibold text-navy">Broadcast notification</h3>
              <p className="text-xs text-slate-500 mt-1">Send an in-app update to a targeted audience.</p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-navy mb-1.5">Audience</label>
              <div className="relative">
                <select
                  value={form.audience}
                  onChange={(e) => setForm({ ...form, audience: e.target.value })}
                  className="appearance-none w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
                >
                  {AUDIENCE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
                <AudienceIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
              <p className="mt-2 text-xs text-slate-500 flex items-start gap-1.5">
                <AudienceIcon size={13} className="mt-0.5 shrink-0 text-blue-500" />
                {audienceOption.description}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-navy">Subject</label>
                <span className="text-xs text-slate-400">{form.title.length}/120</span>
              </div>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value.slice(0, 120) })}
                placeholder="Notification subject"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-navy">Message</label>
                <span className="text-xs text-slate-400">{form.message.length}/800</span>
              </div>
              <textarea
                rows={6}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value.slice(0, 800) })}
                placeholder="Write a clear, actionable notification…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-y min-h-[140px]"
              />
            </div>

            <button
              onClick={send}
              disabled={!canSend}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 text-white text-sm font-semibold px-4 py-3 rounded-xl shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5"
            >
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {sending ? 'Sending…' : 'Send notification'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up" style={{ animationDelay: '120ms' }}>
          <div className="px-5 sm:px-6 py-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-semibold text-navy">Notification history</h3>
              <p className="text-xs text-slate-400 mt-0.5">Recent notifications and delivery status</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1 w-fit">
              {filtered.length} of {rows.length} shown
            </span>
          </div>

          <div className="p-4 border-b border-slate-100 bg-slate-50/60 grid gap-3 md:grid-cols-[1fr_160px_180px]">
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, message, or type…"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'read' | 'unread')}
                className="appearance-none w-full pl-3 pr-9 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
              >
                <option value="all">All statuses</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
              </select>
              <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            <div className="relative">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="appearance-none w-full pl-3 pr-9 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
              >
                <option value="all">All types</option>
                {types.map((type) => <option key={type} value={type}>{notificationTypeMeta(type).label}</option>)}
              </select>
              <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading notifications…" />
          ) : error && rows.length === 0 ? (
            <div className="py-16 text-center px-6">
              <div className="mx-auto p-4 rounded-2xl bg-rose-50 text-rose-500 w-fit mb-4">
                <Bell size={30} />
              </div>
              <p className="font-display font-semibold text-navy">Notifications unavailable</p>
              <p className="text-sm text-slate-500 mt-2">{error}</p>
              <button onClick={load} className="mt-5 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl">
                <Bell size={15} /> Retry
              </button>
            </div>
          ) : (
            <>
              <DataTable
                columns={columns}
                data={pageRows}
                emptyTitle="No notifications found"
                emptyDescription={query || statusFilter !== 'all' || typeFilter !== 'all' ? 'Try adjusting your search or filters.' : 'Broadcast a notification to create history.'}
              />
              <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

interface SystemSettings {
  app_env: string
  match_threshold: number
  match_top_k: number
  max_upload_size_mb: number
  found_data_retention_days: number
  smtp_enabled: boolean
  cors_origins: string[]
}

interface PurgeResult {
  retention_days: number
  reports_purged: number
  photos_deleted: number
  embeddings_deleted: number
}

export function SystemSettingsPage() {
  const [settings, setSettings] = useState<SystemSettings | null>(null)
  const [purging, setPurging] = useState(false)
  const [purgeResult, setPurgeResult] = useState<PurgeResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<SystemSettings>('/admin/system-settings')
      .then((r) => setSettings(r.data))
      .catch(() => setError('Failed to load system settings'))
  }, [])

  const runPurge = async () => {
    setPurging(true); setError(null); setPurgeResult(null)
    try {
      const { data } = await api.post<PurgeResult>('/admin/retention/purge')
      setPurgeResult(data)
    } catch {
      setError('Retention purge failed')
    } finally {
      setPurging(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><Settings size={17} /> System Configuration</h3>
        <p className="text-xs text-slate-500 mb-4">Values are set via environment variables — shown read-only.</p>
        <div className="space-y-3 text-sm">
          {[
            ['Environment', settings?.app_env],
            ['Match similarity threshold', settings ? settings.match_threshold.toFixed(2) : null],
            ['Max match candidates (top-K)', settings?.match_top_k],
            ['Max upload size (MB)', settings?.max_upload_size_mb],
            ['SMTP email', settings ? (settings.smtp_enabled ? 'configured' : 'not configured (dev mode)') : null],
            ['Allowed origins', settings?.cors_origins.join(', ')],
          ].map(([k, v]) => (
            <div key={k as string} className="flex justify-between border-b border-slate-100 pb-3">
              <span className="text-slate-600">{k}</span>
              <span className="font-medium text-navy">{settings ? v : '…'}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="font-semibold text-navy mb-1 flex items-center gap-2"><Database size={17} /> Data & Retention</h3>
        <p className="text-xs text-slate-500 mb-4">
          Found-person photos and facial embeddings are biometric data. Terminal reports older than{' '}
          <strong>{settings?.found_data_retention_days ?? '…'} days</strong> have their photo and
          embeddings purged; report metadata is retained for audit. Pending-verification reports are
          never purged.
        </p>
        <button
          onClick={runPurge}
          disabled={purging}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg"
        >
          <Save size={15} /> {purging ? 'Running…' : 'Run retention purge now'}
        </button>
        {purgeResult && (
          <p className="mt-3 text-sm text-slate-600">
            Purged {purgeResult.reports_purged} report(s): {purgeResult.photos_deleted} photo(s),{' '}
            {purgeResult.embeddings_deleted} embedding(s) deleted (retention: {purgeResult.retention_days} days).
          </p>
        )}
      </div>
    </div>
  )
}

export function ActivityLogsPage() {
  const [rows, setRows] = useState<AdminActivityLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<AdminActivityLog[]>('/admin/activity-logs?limit=200')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }, [])

  const columns: Column<AdminActivityLog>[] = [
    { key: 'created_at', header: 'Timestamp', render: (r) => r.created_at.slice(0, 19).replace('T', ' ') },
    { key: 'user_id', header: 'User', render: (r) => (r.user_id ? `#${r.user_id}` : 'system') },
    { key: 'action', header: 'Action' },
    { key: 'entity', header: 'Entity' },
    { key: 'entity_id', header: 'Reference', render: (r) => r.entity_id ?? '—' },
  ]
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 border-b border-slate-100 flex items-center gap-2">
        <ScrollText size={17} className="text-slate-500" />
        <h3 className="font-semibold text-navy">System Activity Logs</h3>
      </div>
      {loading ? <LoadingSpinner /> : <DataTable columns={columns} data={rows} />}
    </div>
  )
}
