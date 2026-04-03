import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, X } from 'lucide-react'
import { apiUrl } from '../apiBase'

const api = (path, options = {}) =>
  fetch(apiUrl(path), { ...options, credentials: 'include' })

function normalizeRole(role) {
  return String(role ?? '').trim().toLowerCase()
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

function rowMatchesGlobal(row, columns, q) {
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

function formatCellValue(value, type) {
  if (value == null) return '—'
  if (type === 'date') {
    const pretty = formatHumanDate(value)
    return pretty || String(value)
  }
  return String(value)
}

function RowDetailsModal({ open, onClose, title, row }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" aria-modal="true" role="dialog">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg bg-card shadow-xl border border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-xl font-bold text-foreground">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>
        <pre className="text-xs whitespace-pre-wrap break-words bg-background border border-border rounded-sm p-4 text-foreground overflow-x-auto">
          {JSON.stringify(row ?? {}, null, 2)}
        </pre>
      </div>
    </div>
  )
}

export default function AdminReportsPage() {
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

  const [globalSearch, setGlobalSearch] = useState('')
  const [filters, setFilters] = useState([]) // { id, col, type, value?, min?, max?, from?, to? }
  const [draftCol, setDraftCol] = useState('')
  const [sort, setSort] = useState({ col: null, dir: 'asc' }) // dir: asc|desc

  const [openRow, setOpenRow] = useState(null)

  useEffect(() => {
    let cancelled = false
    setAuthLoading(true)
    setAuthError(false)
    api('/api/me')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        if (cancelled) return
        if (normalizeRole(d?.role) !== 'admin') {
          setAuthError(true)
          setProfile(null)
          return
        }
        setProfile(d)
      })
      .catch(() => {
        if (!cancelled) setAuthError(true)
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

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
        if (!cancelled) {
          setReports([])
          setReportsError(`Could not load reports. ${e?.message || ''}`.trim())
        }
      } finally {
        if (!cancelled) setReportsLoading(false)
      }
    }
    loadReports()
    return () => {
      cancelled = true
    }
  }, [profile])

  useEffect(() => {
    if (!selectedReportId) return
    let cancelled = false
    async function loadReport() {
      setReportLoading(true)
      setReportError(null)
      setColumns([])
      setRows([])
      setGlobalSearch('')
      setFilters([])
      setDraftCol('')
      setSort({ col: null, dir: 'asc' })
      try {
        const res = await api(`/api/admin/reports/${selectedReportId}`)
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
        const cols = Array.isArray(data?.columns) ? data.columns : []
        const rws = Array.isArray(data?.rows) ? data.rows : []
        if (!cancelled) {
          setColumns(cols)
          setRows(rws)
          setDraftCol(cols[0] || '')
        }
      } catch (e) {
        if (!cancelled) setReportError(`Could not load report. ${e?.message || ''}`.trim())
      } finally {
        if (!cancelled) setReportLoading(false)
      }
    }
    loadReport()
    return () => {
      cancelled = true
    }
  }, [selectedReportId])

  const columnTypes = useMemo(() => {
    const m = {}
    for (const c of columns) m[c] = inferColumnType(rows, c)
    return m
  }, [columns, rows])

  const filteredRows = useMemo(() => {
    const q = globalSearch.trim()
    const activeFilters = filters.filter((f) => f?.col && f?.type)
    if (!q && activeFilters.length === 0) return rows

    return rows.filter((r) => {
      if (!rowMatchesGlobal(r, columns, q)) return false

      for (const f of activeFilters) {
        const v = r?.[f.col]
        if (f.type === 'text') {
          const needle = String(f.value ?? '').trim().toLowerCase()
          if (!needle) continue
          const hay = v == null ? '' : String(v).toLowerCase()
          if (!hay.includes(needle)) return false
        } else if (f.type === 'number') {
          const n = v == null || v === '' ? null : Number(v)
          if (f.min != null && f.min !== '' && (n == null || n < Number(f.min))) return false
          if (f.max != null && f.max !== '' && (n == null || n > Number(f.max))) return false
        } else if (f.type === 'date') {
          const s = v == null ? '' : String(v)
          const day = s.slice(0, 10)
          if (f.from && day && day < f.from) return false
          if (f.to && day && day > f.to) return false
        }
      }

      return true
    })
  }, [rows, columns, globalSearch, filters])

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

  function addFilter() {
    const col = draftCol
    if (!col) return
    const type = columnTypes[col] || 'text'
    const id = `${col}:${Date.now()}:${Math.random().toString(16).slice(2)}`
    const base = { id, col, type }
    if (type === 'number') setFilters((fs) => [...fs, { ...base, min: '', max: '' }])
    else if (type === 'date') setFilters((fs) => [...fs, { ...base, from: '', to: '' }])
    else setFilters((fs) => [...fs, { ...base, value: '' }])
  }

  function clearAllFilters() {
    setGlobalSearch('')
    setFilters([])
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

      <div className="grid lg:grid-cols-[340px_1fr] gap-6">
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
                      active
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-background hover:bg-muted',
                    ].join(' ')}
                  >
                    <p className="font-heading text-sm font-semibold text-foreground">{r.label}</p>
                    {r.description && <p className="text-xs text-muted-foreground mt-1">{r.description}</p>}
                  </button>
                )
              })}
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
            Data is loaded from the database views and filtered client-side (up to 500 rows per report).
          </div>
        </aside>

        <section className="min-w-0">
          {!selectedReportId ? (
            <div className="bg-card border border-border rounded-lg p-6">
              <p className="text-muted-foreground">Select a report to view results and apply filters.</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-lg p-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
                <div className="min-w-0">
                  <p className="font-heading text-lg font-bold text-foreground truncate">{selectedReport?.label || 'Report'}</p>
                  {selectedReport?.description && (
                    <p className="text-sm text-muted-foreground mt-1">{selectedReport.description}</p>
                  )}
                </div>
                <div className="text-sm text-muted-foreground shrink-0">
                  {reportLoading ? 'Loading…' : `${visibleRows.length} / ${rows.length} rows`}
                </div>
              </div>

              {reportLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
                  <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
                  Loading report…
                </div>
              ) : reportError ? (
                <p className="text-sm text-red-600 dark:text-red-400 py-4">{reportError}</p>
              ) : rows.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">No rows returned.</p>
              ) : (
                <>
                  <div className="flex flex-col gap-3 mb-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={globalSearch}
                        onChange={(e) => setGlobalSearch(e.target.value)}
                        className="w-full sm:flex-1 px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
                        placeholder="Global search (matches any column)…"
                      />
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm border border-border text-foreground hover:bg-muted"
                      >
                        Clear filters
                      </button>
                    </div>

                    <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
                      <div className="flex-1">
                        <label className="block text-xs font-medium text-muted-foreground mb-1">Add column filter</label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <select
                            value={draftCol}
                            onChange={(e) => setDraftCol(e.target.value)}
                            className="w-full sm:w-72 px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
                          >
                            {columns.map((c) => (
                              <option key={c} value={c}>
                                {c} ({columnTypes[c]})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={addFilter}
                            className="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90"
                          >
                            Add filter
                          </button>
                        </div>
                      </div>
                    </div>

                    {filters.length > 0 && (
                      <div className="flex flex-col gap-2">
                        {filters.map((f) => (
                          <div key={f.id} className="flex flex-col sm:flex-row sm:items-end gap-2 p-3 rounded-sm border border-border bg-background">
                            <div className="sm:w-72">
                              <label className="block text-xs font-medium text-muted-foreground mb-1">Column</label>
                              <select
                                value={f.col}
                                onChange={(e) => {
                                  const col = e.target.value
                                  const type = columnTypes[col] || 'text'
                                  setFilters((fs) =>
                                    fs.map((x) => {
                                      if (x.id !== f.id) return x
                                      if (type === 'number') return { id: x.id, col, type, min: '', max: '' }
                                      if (type === 'date') return { id: x.id, col, type, from: '', to: '' }
                                      return { id: x.id, col, type, value: '' }
                                    })
                                  )
                                }}
                                className="w-full px-3 py-2 rounded-sm border border-border bg-card text-foreground text-sm"
                              >
                                {columns.map((c) => (
                                  <option key={c} value={c}>
                                    {c} ({columnTypes[c]})
                                  </option>
                                ))}
                              </select>
                            </div>

                            {f.type === 'number' ? (
                              <>
                                <div className="flex-1">
                                  <label className="block text-xs font-medium text-muted-foreground mb-1">Min</label>
                                  <input
                                    type="number"
                                    value={f.min ?? ''}
                                    onChange={(e) =>
                                      setFilters((fs) => fs.map((x) => (x.id === f.id ? { ...x, min: e.target.value } : x)))
                                    }
                                    className="w-full px-3 py-2 rounded-sm border border-border bg-card text-foreground text-sm"
                                  />
                                </div>
                                <div className="flex-1">
                                  <label className="block text-xs font-medium text-muted-foreground mb-1">Max</label>
                                  <input
                                    type="number"
                                    value={f.max ?? ''}
                                    onChange={(e) =>
                                      setFilters((fs) => fs.map((x) => (x.id === f.id ? { ...x, max: e.target.value } : x)))
                                    }
                                    className="w-full px-3 py-2 rounded-sm border border-border bg-card text-foreground text-sm"
                                  />
                                </div>
                              </>
                            ) : f.type === 'date' ? (
                              <>
                                <div className="flex-1">
                                  <label className="block text-xs font-medium text-muted-foreground mb-1">From</label>
                                  <input
                                    type="date"
                                    value={f.from ?? ''}
                                    onChange={(e) =>
                                      setFilters((fs) => fs.map((x) => (x.id === f.id ? { ...x, from: e.target.value } : x)))
                                    }
                                    className="w-full px-3 py-2 rounded-sm border border-border bg-card text-foreground text-sm"
                                  />
                                </div>
                                <div className="flex-1">
                                  <label className="block text-xs font-medium text-muted-foreground mb-1">To</label>
                                  <input
                                    type="date"
                                    value={f.to ?? ''}
                                    onChange={(e) =>
                                      setFilters((fs) => fs.map((x) => (x.id === f.id ? { ...x, to: e.target.value } : x)))
                                    }
                                    className="w-full px-3 py-2 rounded-sm border border-border bg-card text-foreground text-sm"
                                  />
                                </div>
                              </>
                            ) : (
                              <div className="flex-1">
                                <label className="block text-xs font-medium text-muted-foreground mb-1">Contains</label>
                                <input
                                  type="text"
                                  value={f.value ?? ''}
                                  onChange={(e) =>
                                    setFilters((fs) => fs.map((x) => (x.id === f.id ? { ...x, value: e.target.value } : x)))
                                  }
                                  className="w-full px-3 py-2 rounded-sm border border-border bg-card text-foreground text-sm"
                                  placeholder="Type to filter…"
                                />
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => setFilters((fs) => fs.filter((x) => x.id !== f.id))}
                              className="self-start sm:self-end font-heading text-sm font-semibold tracking-wider px-3 py-2 rounded-sm border border-border text-foreground hover:bg-muted"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="overflow-x-auto border border-border rounded-sm">
                    <table className="min-w-full text-sm">
                      <thead className="bg-muted/40 sticky top-0">
                        <tr>
                          {columns.map((c) => {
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
                                  {c}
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
                            <td className="px-3 py-6 text-muted-foreground" colSpan={columns.length}>
                              No rows match your filters.
                            </td>
                          </tr>
                        ) : (
                          visibleRows.map((r, idx) => (
                            <tr
                              key={idx}
                              className="border-t border-border hover:bg-muted/30 cursor-pointer"
                              onClick={() => setOpenRow(r)}
                            >
                              {columns.map((c) => (
                                <td key={c} className="px-3 py-2 text-foreground/90 whitespace-nowrap">
                                  {formatCellValue(r?.[c], columnTypes[c])}
                                </td>
                              ))}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-3 text-xs text-muted-foreground">
                    Tip: click a row to view full details.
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
      />
    </div>
  )
}

