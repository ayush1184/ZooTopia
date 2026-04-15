import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Download, X } from 'lucide-react'
import { apiUrl } from '../apiBase'
import { useStoredUser } from '../hooks/useStoredUser'

const api = (path, options = {}) =>
  fetch(apiUrl(path), { ...options, credentials: 'include' })

// Known health statuses — must match what VetDashboard allows vets to set
const KNOWN_HEALTH_STATUSES = ['Healthy', 'Sick', 'Injured', 'Under observation', 'Recovering']

// ─── Column label maps ────────────────────────────────────────────────────────

const COLUMN_LABELS = {
  animal_health_summary: {
    animal_id: 'Animal ID',
    animal_name: 'Name',
    species: 'Species',
    enclosure_name: 'Enclosure',
    health_status: 'Health Status',
    latest_visit_date: 'Last Vet Visit',
    latest_diagnosis: 'Last Diagnosis',
    latest_treatment: 'Last Treatment',
    total_vet_spend: 'Total Vet Spend',
  },
  revenue_breakdown_by_venue: {
    venue_type: 'Venue Type',
    venue_id: 'Venue ID',
    venue_name: 'Venue',
    total_revenue: 'Total Revenue',
    top_product_id: 'Top Product ID',
    top_product_name: 'Top Product',
    top_product_qty: 'Units Sold',
    top_product_revenue: 'Top Product Revenue',
  },
  worker_workload: {
    worker_id: 'Worker ID',
    worker_name: 'Name',
    role: 'Role',
    enclosure_name: 'Assigned Enclosure',
    feeding_schedule_count: 'Feeding Schedules',
    vet_record_count: 'Vet Records',
    events_count: 'Events',
    total_responsibilities: 'Total Workload',
  },
  financial_summary: {
    flow_type: 'Type',
    source_type: 'Source',
    category: 'Category',
    record_count: 'Count',
    total_amount: 'Total Amount',
    product_id: 'Product ID',
    product_name: 'Product',
    product_category: 'Product type',
    qty_sold: 'Qty sold',
    product_revenue: 'Revenue',
    line_revenue: 'Line total',
  },
}

const CURRENCY_COLS = new Set([
  'total_vet_spend',
  'total_revenue',
  'top_product_revenue',
  'total_amount',
  'product_revenue',
  'line_revenue',
  'product_price',
  'price',
])

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizeRole(role) {
  return String(role ?? '').trim().toLowerCase()
}

function toTitleCase(col) {
  return col.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function colLabel(reportId, col) {
  return COLUMN_LABELS[reportId]?.[col] ?? toTitleCase(col)
}

function isProbablyNumber(value) {
  if (value == null) return false
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value !== 'string') return false
  const s = value.trim()
  if (!s) return false
  return Number.isFinite(Number(s))
}

function isProbablyDate(value) {
  if (value == null) return false
  const s = String(value).trim()
  return /^\d{4}-\d{2}-\d{2}/.test(s)
}

function inferColumnType(rows, col) {
  for (let i = 0; i < Math.min(rows.length, 25); i++) {
    const v = rows[i]?.[col]
    if (v == null) continue
    if (isProbablyDate(v)) return 'date'
    if (isProbablyNumber(v)) return 'number'
    return 'text'
  }
  return 'text'
}

function rowMatchesSearch(row, columns, q) {
  if (!q) return true
  const needle = q.toLowerCase()
  for (const c of columns) {
    const v = row?.[c]
    if (v == null) continue
    if (String(v).toLowerCase().includes(needle)) return true
  }
  return false
}

function compareValues(a, b) {
  if (a == null && b == null) return 0
  if (a == null) return -1
  if (b == null) return 1
  const av = typeof a === 'string' ? a.toLowerCase() : a
  const bv = typeof b === 'string' ? b.toLowerCase() : b
  if (av < bv) return -1
  if (av > bv) return 1
  return 0
}

function formatHumanDate(value) {
  if (value == null) return ''
  const s = String(value).trim()
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return ''
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function formatCurrency(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function formatCellString(col, value, type) {
  if (value == null) return ''
  if (CURRENCY_COLS.has(col)) return formatCurrency(value)
  if (type === 'date') return formatHumanDate(value) || String(value)
  return String(value)
}

function exportCsv(reportId, columns, rows, columnTypes) {
  const headers = columns.map((c) => colLabel(reportId, c))
  const escape = (s) => {
    const str = s == null ? '' : String(s)
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str
  }
  const lines = [headers.map(escape).join(',')]
  for (const row of rows) {
    const cells = columns.map((c) => escape(formatCellString(c, row[c], columnTypes[c] || 'text')))
    lines.push(cells.join(','))
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${reportId}_${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// ─── Dynamic context line ─────────────────────────────────────────────────────

function buildContextLine(reportId, rows, visibleRows, quickFilters, search, sort, revenueDateFrom, revenueDateTo, venueTypeFilter) {
  const total = rows.length
  const shown = visibleRows.length
  const subjectSingular = {
    animal_health_summary: 'animal',
    revenue_breakdown_by_venue: 'venue',
    worker_workload: 'worker',
    financial_summary: 'category',
  }[reportId] ?? 'record'
  const subject = shown === 1 ? subjectSingular : `${subjectSingular}s`
  const parts = []

  if (reportId === 'animal_health_summary') {
    const { healthStatus, enclosure, visitDateFrom, visitDateTo, minCost, maxCost } = quickFilters
    if (healthStatus === 'never_visited') parts.push('never seen by a vet')
    else if (healthStatus && healthStatus !== 'all') parts.push(`with ${healthStatus} health status`)
    if (enclosure && enclosure !== 'all') parts.push(`in ${enclosure}`)
    if (visitDateFrom && visitDateTo) parts.push(`visited ${formatHumanDate(visitDateFrom)} – ${formatHumanDate(visitDateTo)}`)
    else if (visitDateFrom) parts.push(`visited from ${formatHumanDate(visitDateFrom)}`)
    else if (visitDateTo) parts.push(`visited up to ${formatHumanDate(visitDateTo)}`)
    if (minCost && Number(minCost) > 0) parts.push(`spend ≥ ${formatCurrency(Number(minCost))}`)
    if (maxCost && Number(maxCost) > 0) parts.push(`spend ≤ ${formatCurrency(Number(maxCost))}`)
  }

  if (reportId === 'revenue_breakdown_by_venue') {
    const { minRevenue } = quickFilters
    if (venueTypeFilter === 'GiftShop') parts.push('Gift Shops only')
    else if (venueTypeFilter === 'FoodStand') parts.push('Food Stands only')
    if (minRevenue && Number(minRevenue) > 0) parts.push(`revenue over ${formatCurrency(Number(minRevenue))}`)
    if (revenueDateFrom && revenueDateTo)
      parts.push(`${formatHumanDate(revenueDateFrom)} – ${formatHumanDate(revenueDateTo)}`)
    else if (revenueDateFrom) parts.push(`from ${formatHumanDate(revenueDateFrom)}`)
    else if (revenueDateTo) parts.push(`up to ${formatHumanDate(revenueDateTo)}`)
  }

  if (reportId === 'worker_workload') {
    const { role, minWorkload } = quickFilters
    if (role && role !== 'all') parts.push(`${role} role only`)
    if (minWorkload && Number(minWorkload) > 0) parts.push(`workload over ${minWorkload}`)
  }

  if (reportId === 'financial_summary') {
    if (revenueDateFrom && revenueDateTo)
      parts.push(`${formatHumanDate(revenueDateFrom)} – ${formatHumanDate(revenueDateTo)}`)
    else if (revenueDateFrom) parts.push(`from ${formatHumanDate(revenueDateFrom)}`)
    else if (revenueDateTo) parts.push(`up to ${formatHumanDate(revenueDateTo)}`)
  }

  if (search.trim()) parts.push(`matching "${search.trim()}"`)

  if (sort?.col) {
    const dir = sort.dir === 'asc' ? 'ascending' : 'descending'
    parts.push(`sorted by ${colLabel(reportId, sort.col)} (${dir})`)
  }

  if (parts.length === 0) return `Showing all ${total} ${subject}.`
  return `Showing ${shown} of ${total} ${subject} — ${parts.join(', ')}.`
}

const EMPTY_REPORT_KPIS = {
  animal_health_summary: () => [
    { label: 'Animals', value: '0' },
    { label: 'With Vet Records', value: '0' },
    { label: 'Never Seen by Vet', value: '0', warn: false },
    { label: 'Total Vet Spend', value: formatCurrency(0) },
  ],
  revenue_breakdown_by_venue: () => [
    { label: 'Total Revenue', value: formatCurrency(0) },
    { label: 'Venues', value: '0' },
    { label: 'Top Venue', value: '—' },
    { label: 'Top Venue Revenue', value: formatCurrency(0) },
  ],
  worker_workload: () => [
    { label: 'Workers', value: '0' },
    { label: 'Avg Workload', value: '0.0' },
    { label: 'Busiest Worker', value: '—' },
    { label: 'Peak Workload', value: '—' },
  ],
  financial_summary: () => [
    { label: 'Total Earned', value: formatCurrency(0) },
    { label: 'Total Expenses', value: formatCurrency(0) },
    { label: 'Net Revenue', value: formatCurrency(0) },
    { label: 'Earned Sources', value: '0' },
  ],
}

// ─── KPI computation ──────────────────────────────────────────────────────────
// Receives visibleRows so cards always reflect the current filter state

function computeKpis(reportId, visibleRows) {
  if (!visibleRows.length) {
    const empty = EMPTY_REPORT_KPIS[reportId]
    return empty ? empty() : []
  }

  if (reportId === 'animal_health_summary') {
    const total = visibleRows.length
    const withVisit = visibleRows.filter((r) => r.latest_visit_date != null).length
    const neverSeen = total - withVisit
    const totalSpend = visibleRows.reduce((s, r) => s + (Number(r.total_vet_spend) || 0), 0)
    return [
      { label: 'Animals', value: String(total) },
      { label: 'With Vet Records', value: String(withVisit) },
      { label: 'Never Seen by Vet', value: String(neverSeen), warn: neverSeen > 0 },
      { label: 'Total Vet Spend', value: formatCurrency(totalSpend) },
    ]
  }

  if (reportId === 'revenue_breakdown_by_venue') {
    const totalRev = visibleRows.reduce((s, r) => s + (Number(r.total_revenue) || 0), 0)
    const top = visibleRows.reduce(
      (a, b) => Number(a.total_revenue) >= Number(b.total_revenue) ? a : b,
      visibleRows[0]
    )
    return [
      { label: 'Total Revenue', value: formatCurrency(totalRev) },
      { label: 'Venues', value: String(visibleRows.length) },
      { label: 'Top Venue', value: top?.venue_name ?? '—' },
      { label: 'Top Venue Revenue', value: formatCurrency(Number(top?.total_revenue) || 0) },
    ]
  }

  if (reportId === 'worker_workload') {
    const total = visibleRows.length
    const avg = total > 0
      ? visibleRows.reduce((s, r) => s + (Number(r.total_responsibilities) || 0), 0) / total
      : 0
    const busiest = visibleRows.reduce(
      (a, b) => Number(a.total_responsibilities) >= Number(b.total_responsibilities) ? a : b,
      visibleRows[0]
    )
    return [
      { label: 'Workers', value: String(total) },
      { label: 'Avg Workload', value: avg.toFixed(1) },
      { label: 'Busiest Worker', value: busiest?.worker_name ?? '—' },
      { label: 'Peak Workload', value: String(busiest?.total_responsibilities ?? '—') },
    ]
  }

  if (reportId === 'financial_summary') {
    const earned = visibleRows
      .filter((r) => r.flow_type === 'earned')
      .reduce((s, r) => s + (Number(r.total_amount) || 0), 0)
    const expenses = visibleRows
      .filter((r) => r.flow_type === 'expense')
      .reduce((s, r) => s + (Number(r.total_amount) || 0), 0)
    const net = earned - expenses
    const earnedSources = new Set(
      visibleRows.filter((r) => r.flow_type === 'earned').map((r) => r.source_type)
    ).size
    return [
      { label: 'Total Earned', value: formatCurrency(earned) },
      { label: 'Total Expenses', value: formatCurrency(expenses) },
      { label: 'Net Revenue', value: formatCurrency(net), warn: net < 0 },
      { label: 'Earned Sources', value: String(earnedSources) },
    ]
  }

  return []
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FlowTypeBadge({ value }) {
  const isExpense = String(value ?? '').toLowerCase() === 'expense'
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${
      isExpense
        ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
        : 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
    }`}>
      {isExpense ? 'Expense' : 'Earned'}
    </span>
  )
}

function HealthStatusBadge({ value }) {
  const v = String(value ?? '').toLowerCase()
  let cls = 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
  if (v.includes('healthy')) cls = 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
  else if (v.includes('observation') || v.includes('monitoring'))
    cls = 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300'
  else if (v.includes('critical') || v.includes('sick') || v.includes('ill') || v.includes('injured'))
    cls = 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {value || '—'}
    </span>
  )
}

function RenderCell({ col, value, type, maxWorkload }) {
  if (value == null || value === '')
    return <span className="text-muted-foreground/50 italic text-xs">—</span>

  if (col === 'health_status') return <HealthStatusBadge value={value} />
  if (col === 'flow_type') return <FlowTypeBadge value={value} />

  if (CURRENCY_COLS.has(col))
    return <span className="font-mono tabular-nums">{formatCurrency(value)}</span>

  if (col === 'total_responsibilities' && maxWorkload > 0) {
    const pct = Math.min(100, Math.round((Number(value) / maxWorkload) * 100))
    return (
      <span className="flex items-center gap-2 min-w-[120px]">
        <span className="font-mono tabular-nums text-xs w-6 shrink-0">{value}</span>
        <span className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
          <span className="h-full bg-primary/60 rounded-full block" style={{ width: `${pct}%` }} />
        </span>
      </span>
    )
  }

  if (col === 'venue_type') {
    const isGift = String(value) === 'GiftShop'
    return (
      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
        isGift
          ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300'
          : 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
      }`}>
        {isGift ? 'Gift Shop' : 'Food Stand'}
      </span>
    )
  }

  if (col === 'role') {
    return (
      <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary capitalize">
        {value}
      </span>
    )
  }

  if (type === 'date') return <span>{formatHumanDate(value) || String(value)}</span>

  return <span>{String(value)}</span>
}

function KpiCards({ reportId, visibleRows }) {
  const kpis = useMemo(() => computeKpis(reportId, visibleRows), [reportId, visibleRows])
  if (!kpis.length) return null
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
      {kpis.map((k) => (
        <div
          key={k.label}
          className={`rounded-lg border p-3 flex flex-col gap-1 ${
            k.warn ? 'border-amber-400/60 bg-amber-50 dark:bg-amber-950/20' : 'border-border bg-background'
          }`}
        >
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide leading-tight">
            {k.label}
          </p>
          <p className={`text-xl font-bold font-heading leading-tight tabular-nums ${
            k.warn ? 'text-amber-700 dark:text-amber-400' : 'text-foreground'
          }`}>
            {k.value}
          </p>
        </div>
      ))}
    </div>
  )
}

// Quick filter bars — purpose-built per report
function QuickFilters({ reportId, rows, quickFilters, onChange, revenueDateFrom, revenueDateTo, onRevenueDateChange, venueTypeFilter, onVenueTypeChange }) {
  // Known statuses always shown; any extra DB values appended so nothing is hidden
  const uniqueHealthStatuses = useMemo(() => {
    const fromData = rows.map((r) => r.health_status).filter(Boolean)
    const knownLower = new Set(KNOWN_HEALTH_STATUSES.map((s) => s.toLowerCase()))
    const extras = [...new Set(fromData)].filter((s) => !knownLower.has(s.toLowerCase())).sort()
    return [...KNOWN_HEALTH_STATUSES, ...extras]
  }, [rows])
  const uniqueEnclosures = useMemo(
    () => [...new Set(rows.map((r) => r.enclosure_name).filter(Boolean))].sort(),
    [rows]
  )
  const uniqueRoles = useMemo(
    () => [...new Set(rows.map((r) => r.role).filter(Boolean))].sort(),
    [rows]
  )

  const set = (key, value) => onChange({ ...quickFilters, [key]: value })

  if (reportId === 'animal_health_summary') {
    return (
      <div className="flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Health Status</label>
          <select
            value={quickFilters.healthStatus || 'all'}
            onChange={(e) => set('healthStatus', e.target.value)}
            className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm min-w-[180px]"
          >
            <option value="all">All statuses</option>
            {uniqueHealthStatuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
            <option value="no_status">No status set</option>
            <option value="never_visited">Never visited by vet</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Enclosure</label>
          <select
            value={quickFilters.enclosure || 'all'}
            onChange={(e) => set('enclosure', e.target.value)}
            className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm min-w-[180px]"
          >
            <option value="all">All enclosures</option>
            {uniqueEnclosures.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Visit Date Range</label>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={quickFilters.visitDateFrom || ''}
              onChange={(e) => set('visitDateFrom', e.target.value)}
              className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <input
              type="date"
              value={quickFilters.visitDateTo || ''}
              min={quickFilters.visitDateFrom || undefined}
              onChange={(e) => set('visitDateTo', e.target.value)}
              className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Vet Spend ($)</label>
          <div className="flex items-center gap-2">
            <div className="flex items-center border border-border rounded-sm overflow-hidden">
              <span className="px-2 py-2 text-xs text-muted-foreground bg-muted border-r border-border">Min</span>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={quickFilters.minCost || ''}
                onChange={(e) => set('minCost', e.target.value)}
                className="px-3 py-2 bg-background text-foreground text-sm w-24 outline-none"
              />
            </div>
            <span className="text-xs text-muted-foreground">–</span>
            <div className="flex items-center border border-border rounded-sm overflow-hidden">
              <span className="px-2 py-2 text-xs text-muted-foreground bg-muted border-r border-border">Max</span>
              <input
                type="number"
                min="0"
                placeholder="∞"
                value={quickFilters.maxCost || ''}
                onChange={(e) => set('maxCost', e.target.value)}
                className="px-3 py-2 bg-background text-foreground text-sm w-24 outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (reportId === 'revenue_breakdown_by_venue') {
    const activeType = venueTypeFilter || 'all'
    return (
      <div className="flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Venue Type</label>
          <div className="flex rounded-sm border border-border overflow-hidden text-sm">
            {[['all', 'All'], ['GiftShop', 'Gift Shop'], ['FoodStand', 'Food Stand']].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onVenueTypeChange(val)}
                className={`px-3 py-2 font-heading font-semibold transition-colors ${
                  activeType === val
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background text-foreground hover:bg-muted'
                } ${val !== 'all' ? 'border-l border-border' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Min Revenue</label>
          <div className="flex items-center border border-border rounded-sm overflow-hidden">
            <span className="px-2 py-2 text-sm text-muted-foreground bg-muted border-r border-border">$</span>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={quickFilters.minRevenue || ''}
              onChange={(e) => set('minRevenue', e.target.value)}
              className="px-3 py-2 bg-background text-foreground text-sm w-28 outline-none"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Date Range</label>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={revenueDateFrom}
              onChange={(e) => onRevenueDateChange('from', e.target.value)}
              className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <input
              type="date"
              value={revenueDateTo}
              min={revenueDateFrom || undefined}
              onChange={(e) => onRevenueDateChange('to', e.target.value)}
              className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
            />
          </div>
        </div>
      </div>
    )
  }

  if (reportId === 'worker_workload') {
    return (
      <div className="flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Role</label>
          <select
            value={quickFilters.role || 'all'}
            onChange={(e) => set('role', e.target.value)}
            className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm min-w-[160px]"
          >
            <option value="all">All roles</option>
            {uniqueRoles.map((r) => (
              <option key={r} value={r} className="capitalize">{r}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Min Workload</label>
          <input
            type="number"
            min="0"
            placeholder="0"
            value={quickFilters.minWorkload || ''}
            onChange={(e) => set('minWorkload', e.target.value)}
            className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm w-28"
          />
        </div>
      </div>
    )
  }

  if (reportId === 'financial_summary') {
    return (
      <div className="flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Date Range</label>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={revenueDateFrom}
              onChange={(e) => onRevenueDateChange('from', e.target.value)}
              className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <input
              type="date"
              value={revenueDateTo}
              min={revenueDateFrom || undefined}
              onChange={(e) => onRevenueDateChange('to', e.target.value)}
              className="px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
            />
          </div>
        </div>
      </div>
    )
  }

  return null
}

function DetailSectionTable({ section, reportId, maxWorkload }) {
  const { columns, rows, title, truncated } = section
  const expectedCount = section.expectedCount
  const actualCount = section.actualCount
  const colTypes = useMemo(() => {
    const m = {}
    for (const c of columns) m[c] = inferColumnType(rows, c)
    return m
  }, [columns, rows])

  if (!rows?.length) {
    return (
      <div className="mb-6">
        <h3 className="text-sm font-heading font-semibold text-foreground mb-1">{title}</h3>
        {expectedCount != null && (
          <p className="text-xs text-muted-foreground mb-1">
            Summary row count: {expectedCount} — no matching records returned (check date filters or data).
          </p>
        )}
        <p className="text-xs text-muted-foreground">No rows for this section.</p>
      </div>
    )
  }

  return (
    <div className="mb-6 min-w-0">
      <h3 className="text-sm font-heading font-semibold text-foreground mb-2">{title}</h3>
      {expectedCount != null && actualCount != null && (
        <p className="text-xs text-muted-foreground mb-2">
          Records in this list: <span className="font-mono tabular-nums">{actualCount}</span>
          {expectedCount !== actualCount ? (
            <>
              {' '}
              (summary <span className="font-mono tabular-nums">{expectedCount}</span> — see truncation note if
              capped)
            </>
          ) : (
            <> (matches summary count)</>
          )}
        </p>
      )}
      <div className="overflow-x-auto border border-border rounded-sm">
        <table className="min-w-full text-xs">
          <thead className="bg-muted/40">
            <tr>
              {columns.map((c) => (
                <th key={c} className="text-left px-2 py-1.5 font-semibold text-foreground whitespace-nowrap">
                  {COLUMN_LABELS[reportId]?.[c] ?? toTitleCase(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={idx} className="border-t border-border">
                {columns.map((c) => (
                  <td key={c} className="px-2 py-1.5 text-foreground/90 align-top">
                    <RenderCell
                      col={c}
                      value={r?.[c]}
                      type={colTypes[c] || 'text'}
                      maxWorkload={maxWorkload}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {truncated && (
        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
          List is capped; more rows may exist in the database.
        </p>
      )}
    </div>
  )
}

function RowDetailsModal({
  open,
  onClose,
  title,
  row,
  columns,
  columnTypes,
  reportId,
  maxWorkload,
  revenueDateFrom,
  revenueDateTo,
  venueTypeFilter,
}) {
  const [details, setDetails] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState(null)

  useEffect(() => {
    if (!open || !row || !reportId) {
      setDetails(null)
      setDetailsError(null)
      setDetailsLoading(false)
      return
    }

    let cancelled = false
    async function loadDetails() {
      setDetailsLoading(true)
      setDetailsError(null)
      setDetails(null)
      try {
        const context = {}
        if (revenueDateFrom) context.from = revenueDateFrom
        if (revenueDateTo) context.to = revenueDateTo
        if (venueTypeFilter === 'GiftShop' || venueTypeFilter === 'FoodStand') {
          context.venue_type = venueTypeFilter
        }
        const res = await api(`/api/admin/reports/${reportId}/row-details`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ row, context }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
        if (!cancelled) setDetails(data)
      } catch (e) {
        if (!cancelled) setDetailsError(e?.message || 'Failed to load details')
      } finally {
        if (!cancelled) setDetailsLoading(false)
      }
    }
    loadDetails()
    return () => {
      cancelled = true
    }
  }, [open, row, reportId, revenueDateFrom, revenueDateTo, venueTypeFilter])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" aria-modal="true" role="dialog">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-lg bg-card shadow-xl border border-border p-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">{title}</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Underlying records — every table below is the raw data rolled up into this summary row.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {detailsLoading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
            <span
              className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"
              aria-hidden
            />
            Loading all source rows from the database…
          </div>
        )}

        {detailsError && (
          <p className="text-sm text-red-600 dark:text-red-400 py-4">{detailsError}</p>
        )}

        {!detailsLoading && !detailsError && (
          <>
            {Array.isArray(details?.sections) && details.sections.length > 0 && (
              <div className="mb-4 pb-4 border-b border-border">
                <h3 className="font-heading text-base font-semibold text-foreground">All data behind this summary</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  These are the individual database rows (not the aggregate line from the report grid).
                </p>
              </div>
            )}

            {Array.isArray(details?.sections) &&
              details.sections.map((section) => (
                <DetailSectionTable
                  key={section.id}
                  section={section}
                  reportId={reportId}
                  maxWorkload={maxWorkload}
                />
              ))}
          </>
        )}

        {!detailsLoading && details?.provenance && (
          <div className="mt-6 p-4 rounded-lg border border-border bg-muted/20">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              How this summary is built (provenance)
            </p>
            <p className="text-sm font-heading font-semibold text-foreground">{details.provenance.title}</p>
            {details.provenance.viewOrQuery && (
              <p className="text-xs font-mono text-muted-foreground mt-1">{details.provenance.viewOrQuery}</p>
            )}
            <p className="text-sm text-foreground/90 mt-2 leading-relaxed">{details.provenance.description}</p>
          </div>
        )}

        <details className="mt-6 pt-4 border-t border-border">
          <summary className="cursor-pointer text-sm font-heading font-semibold text-muted-foreground hover:text-foreground">
            Report row totals (reference — same as the grid)
          </summary>
          <p className="text-xs text-muted-foreground mt-2 mb-3">
            Optional: the aggregate line you clicked. The assignment is the underlying tables above.
          </p>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 mt-2">
            {columns.map((col) => {
              const value = row?.[col]
              const type = columnTypes[col] || 'text'
              return (
                <div key={col} className="flex flex-col gap-1 border-b border-border/50 pb-3">
                  <dt className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {colLabel(reportId, col)}
                  </dt>
                  <dd className="text-sm text-foreground">
                    <RenderCell col={col} value={value} type={type} maxWorkload={maxWorkload} />
                  </dd>
                </div>
              )
            })}
          </dl>
        </details>
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function AdminReportsPage() {
  const storedUser = useStoredUser()
  const [profile, setProfile] = useState(null)
  const [authError, setAuthError] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)

  const [reports, setReports] = useState([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const [reportsError, setReportsError] = useState(null)

  const [selectedReportId, setSelectedReportId] = useState(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState(null)
  const [columns, setColumns] = useState([])
  const [rows, setRows] = useState([])
  const [lastLoadedAt, setLastLoadedAt] = useState(null)

  const [search, setSearch] = useState('')
  const [quickFilters, setQuickFilters] = useState({})
  const [sort, setSort] = useState({ col: null, dir: 'asc' })

  // Revenue date filters cause a server re-fetch (the view aggregates, so filtering must be server-side)
  const [revenueDateFrom, setRevenueDateFrom] = useState('')
  const [revenueDateTo, setRevenueDateTo] = useState('')

  // Venue type filter — server-side query param for revenue report
  const [venueTypeFilter, setVenueTypeFilter] = useState('all')

  const [openRow, setOpenRow] = useState(null)

  // The full API URL for the current report — changing any server-side filter re-triggers the fetch
  const reportApiUrl = useMemo(() => {
    if (!selectedReportId) return null
    const needsParams =
      (selectedReportId === 'revenue_breakdown_by_venue' &&
        (revenueDateFrom || revenueDateTo || venueTypeFilter !== 'all')) ||
      (selectedReportId === 'financial_summary' && (revenueDateFrom || revenueDateTo))
    if (needsParams) {
      const params = new URLSearchParams()
      if (revenueDateFrom) params.set('from', revenueDateFrom)
      if (revenueDateTo) params.set('to', revenueDateTo)
      if (selectedReportId === 'revenue_breakdown_by_venue' && venueTypeFilter !== 'all')
        params.set('venue_type', venueTypeFilter)
      return `/api/admin/reports/${selectedReportId}?${params.toString()}`
    }
    return `/api/admin/reports/${selectedReportId}`
  }, [selectedReportId, revenueDateFrom, revenueDateTo, venueTypeFilter])

  useEffect(() => {
    let cancelled = false
    setAuthLoading(true)
    setAuthError(false)
    api('/api/me')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        if (cancelled) return
        if (normalizeRole(d?.role) !== 'admin') { setAuthError(true); setProfile(null); return }
        setProfile(d)
      })
      .catch(() => { if (!cancelled) setAuthError(true) })
      .finally(() => { if (!cancelled) setAuthLoading(false) })
    return () => { cancelled = true }
  }, [storedUser])

  useEffect(() => {
    if (!profile) return
    let cancelled = false
    async function loadReports() {
      setReportsLoading(true)
      setReportsError(null)
      try {
        const res = await api('/api/admin/reports')
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
        if (!cancelled) setReports(Array.isArray(data) ? data : [])
      } catch (e) {
        if (!cancelled) { setReports([]); setReportsError(`Could not load reports. ${e?.message || ''}`.trim()) }
      } finally {
        if (!cancelled) setReportsLoading(false)
      }
    }
    loadReports()
    return () => { cancelled = true }
  }, [profile])

  // Reset client-side filters when the selected report changes
  useEffect(() => {
    setSearch('')
    setQuickFilters({})
    setSort({ col: null, dir: 'asc' })
    setRevenueDateFrom('')
    setRevenueDateTo('')
    setVenueTypeFilter('all')
  }, [selectedReportId])

  // Fetch report data — re-runs whenever the API URL changes (covers date filter changes)
  useEffect(() => {
    if (!reportApiUrl) return
    let cancelled = false
    async function loadReport() {
      setReportLoading(true)
      setReportError(null)
      setColumns([])
      setRows([])
      setLastLoadedAt(null)
      try {
        const res = await api(reportApiUrl)
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
        const cols = Array.isArray(data?.columns) ? data.columns : []
        const rws = Array.isArray(data?.rows) ? data.rows : []
        if (!cancelled) {
          setColumns(cols)
          setRows(rws)
          setLastLoadedAt(new Date())
        }
      } catch (e) {
        if (!cancelled) setReportError(`Could not load report. ${e?.message || ''}`.trim())
      } finally {
        if (!cancelled) setReportLoading(false)
      }
    }
    loadReport()
    return () => { cancelled = true }
  }, [reportApiUrl])

  const displayColumns = useMemo(() => {
    if (columns.length > 0) return columns
    if (selectedReportId && COLUMN_LABELS[selectedReportId]) {
      return Object.keys(COLUMN_LABELS[selectedReportId])
    }
    return []
  }, [columns, selectedReportId])

  const columnTypes = useMemo(() => {
    const m = {}
    for (const c of displayColumns) m[c] = inferColumnType(rows, c)
    return m
  }, [displayColumns, rows])

  const filteredRows = useMemo(() => {
    let result = rows

    if (selectedReportId === 'animal_health_summary') {
      const { healthStatus, enclosure, visitDateFrom, visitDateTo, minCost, maxCost } = quickFilters
      if (healthStatus === 'never_visited') {
        result = result.filter((r) => r.latest_visit_date == null)
      } else if (healthStatus === 'no_status') {
        result = result.filter((r) => !r.health_status)
      } else if (healthStatus && healthStatus !== 'all') {
        // Exact case-insensitive match against the real DB value
        const target = healthStatus.toLowerCase()
        result = result.filter((r) => String(r.health_status ?? '').toLowerCase() === target)
      }
      if (enclosure && enclosure !== 'all') {
        result = result.filter((r) => r.enclosure_name === enclosure)
      }
      if (visitDateFrom) {
        result = result.filter((r) => r.latest_visit_date != null && r.latest_visit_date >= visitDateFrom)
      }
      if (visitDateTo) {
        result = result.filter((r) => r.latest_visit_date != null && r.latest_visit_date <= visitDateTo)
      }
      if (minCost && Number(minCost) > 0) {
        result = result.filter((r) => Number(r.total_vet_spend) >= Number(minCost))
      }
      if (maxCost && Number(maxCost) > 0) {
        result = result.filter((r) => Number(r.total_vet_spend) <= Number(maxCost))
      }
    }

    if (selectedReportId === 'revenue_breakdown_by_venue') {
      const { minRevenue } = quickFilters
      if (minRevenue && Number(minRevenue) > 0) {
        result = result.filter((r) => Number(r.total_revenue) >= Number(minRevenue))
      }
    }

    if (selectedReportId === 'worker_workload') {
      const { role, minWorkload } = quickFilters
      if (role && role !== 'all') {
        result = result.filter((r) => r.role === role)
      }
      if (minWorkload && Number(minWorkload) > 0) {
        result = result.filter((r) => Number(r.total_responsibilities) >= Number(minWorkload))
      }
    }

    if (search.trim()) {
      result = result.filter((r) => rowMatchesSearch(r, displayColumns, search))
    }

    return result
  }, [rows, displayColumns, search, quickFilters, selectedReportId])

  const visibleRows = useMemo(() => {
    if (!sort?.col) return filteredRows
    const dir = sort.dir === 'desc' ? -1 : 1
    const col = sort.col
    const type = columnTypes[col] || 'text'
    const copy = [...filteredRows]
    copy.sort((ra, rb) => {
      const a = ra?.[col]
      const b = rb?.[col]
      if (type === 'number') return (Number(a) - Number(b)) * dir
      if (type === 'date') return compareValues(String(a ?? ''), String(b ?? '')) * dir
      return compareValues(a, b) * dir
    })
    return copy
  }, [filteredRows, sort, columnTypes])

  const maxWorkload = useMemo(
    () => Math.max(0, ...rows.map((r) => Number(r.total_responsibilities) || 0)),
    [rows]
  )

  const hasActiveFilters = useMemo(() => {
    if (search.trim()) return true
    if (revenueDateFrom || revenueDateTo) return true
    if (venueTypeFilter && venueTypeFilter !== 'all') return true
    return Object.entries(quickFilters).some(([k, v]) => {
      if (!v) return false
      if (['healthStatus', 'role', 'enclosure'].includes(k) && v === 'all') return false
      if (['minRevenue', 'minWorkload'].includes(k) && Number(v) <= 0) return false
      return true
    })
  }, [search, quickFilters, revenueDateFrom, revenueDateTo, venueTypeFilter])

  const contextLine = useMemo(
    () =>
      !reportLoading && selectedReportId
        ? buildContextLine(
            selectedReportId,
            rows,
            visibleRows,
            quickFilters,
            search,
            sort,
            revenueDateFrom,
            revenueDateTo,
            venueTypeFilter,
          )
        : null,
    [
      reportLoading,
      selectedReportId,
      rows,
      visibleRows,
      quickFilters,
      search,
      sort,
      revenueDateFrom,
      revenueDateTo,
      venueTypeFilter,
    ],
  )

  function handleRevenueDateChange(which, value) {
    if (which === 'from') setRevenueDateFrom(value)
    else setRevenueDateTo(value)
  }

  function clearAllFilters() {
    setSearch('')
    setQuickFilters({})
    setSort({ col: null, dir: 'asc' })
    setRevenueDateFrom('')
    setRevenueDateTo('')
    setVenueTypeFilter('all')
  }

  function toggleSort(col) {
    setSort((s) => {
      if (s.col !== col) return { col, dir: 'asc' }
      if (s.dir === 'asc') return { col, dir: 'desc' }
      return { col: null, dir: 'asc' }
    })
  }

  const selectedReport = reports.find((r) => r.id === selectedReportId) || null

  if (authLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
          Loading…
        </div>
      </div>
    )
  }

  if (authError) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">Access denied</h2>
          <p className="text-muted-foreground mb-4">This page is only available to administrators.</p>
          <Link
            to="/"
            className="inline-block font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90"
          >
            Go to home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold text-foreground flex items-center gap-2">
          <BarChart3 size={22} aria-hidden />
          Admin Reports
        </h1>
        {profile && (
          <p className="text-muted-foreground mt-1">
            Welcome, {profile.first_name} {profile.last_name}
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium capitalize">
              {profile.role}
            </span>
          </p>
        )}
      </div>

      <div className="grid lg:grid-cols-[300px_1fr] gap-6">
        {/* Sidebar */}
        <aside className="bg-card border border-border rounded-lg p-4 h-fit">
          <p className="font-heading text-sm font-semibold text-foreground mb-2">Built-in reports</p>
          {reportsLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
              <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
              Loading report options…
            </div>
          ) : reportsError ? (
            <p className="text-sm text-red-600 dark:text-red-400">{reportsError}</p>
          ) : reports.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reports available.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {reports.map((r) => {
                const active = r.id === selectedReportId
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedReportId(r.id)}
                    className={[
                      'text-left p-3 rounded-sm border transition-colors',
                      active ? 'border-primary bg-primary/10' : 'border-border bg-background hover:bg-muted',
                    ].join(' ')}
                  >
                    <p className="font-heading text-sm font-semibold text-foreground">{r.label}</p>
                    {r.description && (
                      <p className="text-xs text-muted-foreground mt-1">{r.description}</p>
                    )}
                  </button>
                )
              })}
            </div>
          )}
          <div className="mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
            Data is loaded on demand (up to 500 rows per report).
          </div>
        </aside>

        {/* Main content */}
        <section className="min-w-0">
          {!selectedReportId ? (
            <div className="bg-card border border-border rounded-lg p-6">
              <p className="text-muted-foreground">Select a report from the sidebar to view results.</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-lg p-4">
              {/* Report header */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <p className="font-heading text-lg font-bold text-foreground">
                    {selectedReport?.label || 'Report'}
                  </p>
                  {/* Dynamic context line — reflects current filter state */}
                  {!reportLoading && contextLine && (
                    <p className={`text-sm mt-0.5 transition-colors ${
                      hasActiveFilters ? 'text-primary font-medium' : 'text-muted-foreground'
                    }`}>
                      {contextLine}
                    </p>
                  )}
                  {lastLoadedAt && !reportLoading && (
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      Last loaded:{' '}
                      {lastLoadedAt.toLocaleString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric',
                        hour: 'numeric', minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!reportLoading && rows.length > 0 && (
                    <button
                      type="button"
                      onClick={() => exportCsv(selectedReportId, displayColumns, visibleRows, columnTypes)}
                      className="flex items-center gap-1.5 font-heading text-xs font-semibold tracking-wider px-3 py-1.5 rounded-sm border border-border text-foreground hover:bg-muted transition-colors"
                      title="Export current view to CSV"
                    >
                      <Download size={13} aria-hidden />
                      Export CSV
                    </button>
                  )}
                </div>
              </div>

              {reportLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
                  <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
                  Loading report…
                </div>
              ) : reportError ? (
                <p className="text-sm text-red-600 dark:text-red-400 py-4">{reportError}</p>
              ) : (
                <>
                  {/* KPI cards — driven by visibleRows so they update with filters */}
                  <KpiCards reportId={selectedReportId} visibleRows={visibleRows} />

                  {/* Filters */}
                  <div className="flex flex-col gap-3 mb-4 p-3 rounded-sm border border-border bg-background/50">
                    <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end justify-between">
                      <QuickFilters
                        reportId={selectedReportId}
                        rows={rows}
                        quickFilters={quickFilters}
                        onChange={setQuickFilters}
                        revenueDateFrom={revenueDateFrom}
                        revenueDateTo={revenueDateTo}
                        onRevenueDateChange={handleRevenueDateChange}
                        venueTypeFilter={venueTypeFilter}
                        onVenueTypeChange={setVenueTypeFilter}
                      />
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="flex items-center gap-1.5 font-heading text-xs font-semibold tracking-wider px-3 py-2 rounded-sm border border-border text-foreground hover:bg-muted shrink-0"
                        >
                          <X size={12} aria-hidden />
                          Clear all
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
                      placeholder="Search by name, species, enclosure…"
                    />
                  </div>

                  {/* Data table */}
                  <div className="overflow-x-auto border border-border rounded-sm">
                    <table className="min-w-full text-sm">
                      <thead className="bg-muted/40 sticky top-0">
                        <tr>
                          {displayColumns.map((c) => {
                            const active = sort.col === c
                            const indicator = active ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''
                            return (
                              <th
                                key={c}
                                className="text-left px-3 py-2 font-semibold text-foreground whitespace-nowrap select-none"
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleSort(c)}
                                  className={active ? 'text-primary' : 'text-foreground hover:text-primary'}
                                >
                                  {colLabel(selectedReportId, c)}
                                  <span className="text-xs">{indicator}</span>
                                </button>
                              </th>
                            )
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.length === 0 ? (
                          <tr className="border-t border-border">
                            <td
                              className="px-3 py-6 text-muted-foreground"
                              colSpan={Math.max(1, displayColumns.length)}
                            >
                              {rows.length > 0
                                ? 'No rows match your filters.'
                                : (selectedReportId === 'revenue_breakdown_by_venue' || selectedReportId === 'financial_summary')
                                    && (revenueDateFrom || revenueDateTo)
                                  ? 'No data found for the selected date range.'
                                  : 'No rows returned for this report.'}
                            </td>
                          </tr>
                        ) : (
                          visibleRows.map((r, idx) => (
                            <tr
                              key={idx}
                              className="border-t border-border hover:bg-muted/30 cursor-pointer"
                              onClick={() => setOpenRow(r)}
                            >
                              {displayColumns.map((c) => (
                                <td key={c} className="px-3 py-2 text-foreground/90 whitespace-nowrap">
                                  <RenderCell
                                    col={c}
                                    value={r?.[c]}
                                    type={columnTypes[c] || 'text'}
                                    maxWorkload={maxWorkload}
                                  />
                                </td>
                              ))}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {selectedReportId === 'financial_summary' && (revenueDateFrom || revenueDateTo) && (
                    <p className="mt-3 text-xs text-amber-600 dark:text-amber-400">
                      Note: The ticket total in this summary includes all tickets; click a row and open details to list
                      tickets filtered by purchase date (<code className="font-mono">date_bought</code>).
                    </p>
                  )}
                  <div className="mt-3 text-xs text-muted-foreground">
                    Click a row to open every underlying record that builds that line (transactions, line items, vet
                    visits, etc.); provenance and grid totals are secondary in the modal. Export CSV respects current
                    filters.
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <RowDetailsModal
        open={Boolean(openRow)}
        onClose={() => setOpenRow(null)}
        title={selectedReport?.label || 'Row details'}
        row={openRow}
        columns={displayColumns}
        columnTypes={columnTypes}
        reportId={selectedReportId}
        maxWorkload={maxWorkload}
        revenueDateFrom={revenueDateFrom}
        revenueDateTo={revenueDateTo}
        venueTypeFilter={venueTypeFilter}
      />
    </div>
  )
}
