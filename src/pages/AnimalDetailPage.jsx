import { useState, useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PawPrint, ArrowLeft, History, X, Stethoscope } from 'lucide-react'
import { apiUrl } from '../apiBase'
import { USER_STORAGE_KEY } from '../ticketCart'

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground shrink-0 sm:w-40">{label}</dt>
      <dd className="text-foreground">{value ?? '—'}</dd>
    </div>
  )
}

function formatDate(dateStr) {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleDateString()
  } catch {
    return dateStr
  }
}

/** @returns {string | null} toast message if the worker may not act on this animal; null if allowed */
function enclosureGateMessage(me, animal) {
  if (!me || !animal) return 'Not your enclosure.'
  if (me.type !== 'worker') return 'Not your enclosure.'
  if (me.enclosure_id == null) return "You don't have an assigned enclosure."
  if (Number(me.enclosure_id) !== Number(animal.enclosure_id)) return 'Not your enclosure.'
  return null
}

function formatRecordDate(dateStr) {
  if (!dateStr) return '—'
  const m = String(dateStr).match(/(\d{4})-(\d{2})-(\d{2})/)
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }
  return String(dateStr)
}

export default function AnimalDetailPage() {
  const { id } = useParams()
  const [animal, setAnimal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(() => {
    try {
      const s = localStorage.getItem(USER_STORAGE_KEY)
      return s ? JSON.parse(s) : null
    } catch {
      return null
    }
  })

  const [me, setMe] = useState(null)
  const [meLoading, setMeLoading] = useState(true)

  const [historyOpen, setHistoryOpen] = useState(false)
  const [records, setRecords] = useState(null)
  const [recordsLoading, setRecordsLoading] = useState(false)
  const [recordsError, setRecordsError] = useState(null)

  const [toast, setToast] = useState(null)
  const historyPanelRef = useRef(null)

  const [reportOpen, setReportOpen] = useState(false)
  const [reportNotes, setReportNotes] = useState('')
  const [reportSaving, setReportSaving] = useState(false)
  const [reportError, setReportError] = useState(null)
  const [reportSuccess, setReportSuccess] = useState(false)
  const reportPanelRef = useRef(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 5500)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    let cancelled = false
    async function fetchMe() {
      setMeLoading(true)
      try {
        const res = await fetch(apiUrl('/api/me'), { credentials: 'include' })
        if (cancelled) return
        if (res.status === 401) {
          setMe(null)
          return
        }
        if (!res.ok) {
          setMe(null)
          return
        }
        const data = await res.json()
        setMe(data)
      } catch {
        if (!cancelled) setMe(null)
      } finally {
        if (!cancelled) setMeLoading(false)
      }
    }
    fetchMe()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    async function fetchAnimal() {
      try {
        const res = await fetch(apiUrl(`/api/animals/${id}`), { credentials: 'include' })
        if (cancelled) return
        if (res.status === 404) {
          setError('Animal not found')
          setAnimal(null)
          return
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || 'Failed to load animal')
          setAnimal(null)
          return
        }
        const data = await res.json()
        setAnimal(data)
        setError(null)
      } catch {
        if (!cancelled) {
          setError('Unable to reach server.')
          setAnimal(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchAnimal()
    return () => { cancelled = true }
  }, [id])

  useEffect(() => {
    if (!historyOpen && !reportOpen) return
    function onKey(e) {
      if (e.key === 'Escape') {
        setHistoryOpen(false)
        setReportOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [historyOpen, reportOpen])

  useEffect(() => {
    if (!historyOpen) return
    const el = historyPanelRef.current
    el?.focus()
  }, [historyOpen])

  useEffect(() => {
    if (!reportOpen) return
    const el = reportPanelRef.current
    el?.focus()
  }, [reportOpen])

  const showWorkerActions = !meLoading && me?.type === 'worker'

  async function handleHistoryClick() {
    if (!animal || !me) return
    const denied = enclosureGateMessage(me, animal)
    if (denied) {
      setToast({ message: denied })
      return
    }
    setHistoryOpen(true)
    setRecordsLoading(true)
    setRecordsError(null)
    setRecords(null)
    try {
      const res = await fetch(apiUrl(`/api/worker/animals/${animal.animal_id}/vet-records`), {
        credentials: 'include',
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const msg = data.error || 'Failed to load medical history.'
        setRecordsError(msg)
        setRecords([])
        if (res.status === 403) {
          setToast({ message: 'Not your enclosure.' })
          setHistoryOpen(false)
        }
        return
      }
      setRecords(Array.isArray(data) ? data : [])
    } catch {
      setRecordsError('Unable to reach server.')
      setRecords([])
    } finally {
      setRecordsLoading(false)
    }
  }

  function handleReportSickClick() {
    if (!animal || !me) return
    const denied = enclosureGateMessage(me, animal)
    if (denied) {
      setToast({ message: denied })
      return
    }
    setReportError(null)
    setReportSuccess(false)
    setReportOpen(true)
  }

  async function handleReportSickSubmit(e) {
    e.preventDefault()
    if (!animal || !me) return
    const denied = enclosureGateMessage(me, animal)
    if (denied) {
      setToast({ message: denied })
      setReportOpen(false)
      return
    }
    setReportSaving(true)
    setReportError(null)
    setReportSuccess(false)
    try {
      const res = await fetch(apiUrl('/api/worker/report-sick'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          animal_id: Number(animal.animal_id),
          notes: reportNotes.trim() ? reportNotes.trim() : null,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (res.status === 403) {
          setToast({ message: data.error || 'Not your enclosure.' })
          setReportOpen(false)
          return
        }
        setReportError(data.error || 'Failed to submit report.')
        return
      }
      setReportSuccess(true)
      setReportNotes('')
      setTimeout(() => setReportSuccess(false), 5000)
    } catch {
      setReportError('Unable to reach server.')
    } finally {
      setReportSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading animal…</span>
      </div>
    )
  }

  if (error || !animal) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">
            {error || 'Animal not found'}
          </h2>
          <Link
            to="/animals"
            className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to animals
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link
        to="/animals"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to animals
      </Link>

      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-4 min-w-0">
          <div
            className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center shrink-0"
            aria-hidden
          >
            <PawPrint className="w-8 h-8 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="font-heading text-2xl font-bold text-foreground">{animal.name}</h1>
            <p className="text-muted-foreground">
              {animal.species_name}
              {animal.scientific_name && (
                <span className="italic text-sm ml-1">({animal.scientific_name})</span>
              )}
            </p>
          </div>
        </div>
        {showWorkerActions && (
          <div className="shrink-0 flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleHistoryClick}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              <History className="w-4 h-4" aria-hidden />
              History
            </button>
            <button
              type="button"
              onClick={handleReportSickClick}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              <Stethoscope className="w-4 h-4" aria-hidden />
              Report sick
            </button>
          </div>
        )}
      </div>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">About</h2>
        <dl className="flex flex-col gap-4">
          <Field label="Birth date" value={formatDate(animal.birth_date)} />
          <Field label="Sex" value={animal.sex} />
          {user && user.role !== 'customer' && (
            <Field label="Health status" value={animal.health_status} />
          )}
          <Field label="Weight" value={animal.weight != null ? `${animal.weight} kg` : null} />
        </dl>
      </section>

      <section className="bg-card border border-border rounded-lg p-6 mb-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Species</h2>
        <dl className="flex flex-col gap-4">
          <Field label="Common name" value={animal.species_name} />
          <Field label="Scientific name" value={animal.scientific_name} />
          <Field label="Conservation status" value={animal.conservation_status} />
          <Field label="Diet type" value={animal.diet_type} />
        </dl>
      </section>

      <section className="bg-card border border-border rounded-lg p-6">
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Home</h2>
        <dl className="flex flex-col gap-4">
          <Field label="Enclosure" value={animal.enclosure_name} />
          <Field label="Enclosure type" value={animal.enclosure_type} />
          <Field label="Zone" value={animal.location_zone} />
          <Field label="Capacity" value={animal.capacity != null ? String(animal.capacity) : null} />
        </dl>
      </section>

      {reportOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="animal-report-sick-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setReportOpen(false)
          }}
        >
          <div
            ref={reportPanelRef}
            tabIndex={-1}
            className="w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col rounded-xl border border-border bg-card shadow-lg outline-none"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 shrink-0">
              <h2 id="animal-report-sick-title" className="font-heading text-lg font-semibold text-foreground">
                Report sick animal
              </h2>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReportSickSubmit} className="overflow-y-auto px-4 py-4 flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                If you notice signs of illness, report it here. A veterinarian will be notified to assess{' '}
                <span className="text-foreground font-medium">{animal.name}</span>.
              </p>
              {reportError && (
                <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                  {reportError}
                </p>
              )}
              {reportSuccess && (
                <p className="text-sm text-emerald-700 dark:text-emerald-400" role="status">
                  Report submitted. The vet team has been notified.
                </p>
              )}
              <div>
                <label htmlFor="report-sick-notes" className="block text-sm font-medium text-foreground mb-1.5">
                  Observations / notes
                </label>
                <textarea
                  id="report-sick-notes"
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm resize-none min-h-[100px]"
                  rows={4}
                  placeholder="Describe what you observed (e.g. lethargy, loss of appetite, unusual behaviour)…"
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  disabled={reportSaving}
                  className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-60 disabled:pointer-events-none"
                >
                  {reportSaving ? 'Submitting…' : 'Submit report'}
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="text-sm font-medium px-4 py-2.5 rounded-lg border border-border bg-background hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="animal-history-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setHistoryOpen(false)
          }}
        >
          <div
            ref={historyPanelRef}
            tabIndex={-1}
            className="w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col rounded-xl border border-border bg-card shadow-lg outline-none"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 shrink-0">
              <h2 id="animal-history-title" className="font-heading text-lg font-semibold text-foreground">
                Medical history
              </h2>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-4">
              {recordsLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-6 justify-center">
                  <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  Loading…
                </div>
              ) : recordsError ? (
                <p className="text-sm text-red-600 dark:text-red-400">{recordsError}</p>
              ) : records && records.length === 0 ? (
                <p className="text-sm text-muted-foreground">No vet records yet.</p>
              ) : records ? (
                <ul className="flex flex-col gap-3">
                  {records.map((r) => (
                    <li
                      key={r.vet_record_id}
                      className="rounded-lg border border-border bg-background p-3 text-sm"
                    >
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="font-medium text-foreground">{formatRecordDate(r.visit_date)}</span>
                        {(r.first_name || r.last_name) && (
                          <span className="text-xs text-muted-foreground">
                            by {r.first_name} {r.last_name}
                          </span>
                        )}
                        {r.cost != null && r.cost !== '' && (
                          <span className="text-xs text-muted-foreground">
                            ${Number(r.cost).toFixed(2)}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-foreground">{r.diagnosis}</p>
                      {r.treatment && (
                        <p className="mt-1 text-muted-foreground">Treatment: {r.treatment}</p>
                      )}
                      {r.notes && (
                        <p className="mt-1 text-muted-foreground italic">{r.notes}</p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className="fixed bottom-6 left-1/2 z-[100] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-lg animate-fade-in dark:border-amber-900/50 dark:bg-amber-950/90 dark:text-amber-100"
          role="status"
          aria-live="polite"
        >
          <p>{toast.message}</p>
        </div>
      )}
    </div>
  )
}
