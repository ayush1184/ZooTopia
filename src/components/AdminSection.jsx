import { useState, useEffect, useRef, useCallback } from 'react'
import { X, Plus, Trash2, ChevronDown, BarChart3 } from 'lucide-react'

const api = (path, options = {}) =>
  fetch(path, { ...options, credentials: 'include' })

function AddModal({ isOpen, onClose, title, children, onSubmit, onSuccess, submitLabel = 'Add', successText = 'Saved successfully.', submitClassName }) {
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    const handleEscape = (e) => e.key === 'Escape' && onClose()
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
      setMessage(null)
    }
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage(null)
    setSubmitting(true)
    try {
      const result = await onSubmit(e)
      if (result?.error) {
        setMessage({ type: 'error', text: result.error })
      } else {
        setMessage({ type: 'success', text: successText })
        e.target.reset()
        onSuccess?.()
        setTimeout(() => {
          onClose()
        }, 800)
      }
    } catch {
      setMessage({ type: 'error', text: 'Request failed.' })
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      aria-modal="true"
      role="dialog"
      aria-labelledby="admin-modal-title"
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-lg bg-card shadow-xl border border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 id="admin-modal-title" className="font-heading text-xl font-bold text-foreground">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {children}
          <div className="flex items-center gap-3 mt-2">
            <button
              type="submit"
              disabled={submitting}
              className={submitClassName || "font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"}
            >
              {submitting ? 'Saving…' : submitLabel}
            </button>
            {message && (
              <span className={message.type === 'error' ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}>
                {message.text}
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

function Input({ label, name, type = 'text', required, placeholder, defaultValue = '' }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-sm font-medium text-foreground">{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="border border-border rounded px-3 py-2 text-foreground bg-background"
      />
    </div>
  )
}

function Select({ label, name, required, options, valueKey = 'id', labelKey = 'name' }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-sm font-medium text-foreground">{label}</label>
      <select
        id={name}
        name={name}
        required={required}
        className="border border-border rounded px-3 py-2 text-foreground bg-background"
      >
        <option value="">Select…</option>
        {options.map((opt) => (
          <option key={opt[valueKey]} value={opt[valueKey]}>
            {opt[labelKey]}
          </option>
        ))}
      </select>
    </div>
  )
}

function ReportModal({ isOpen, onClose, title, loading, error, columns, rows }) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      aria-modal="true"
      role="dialog"
      aria-labelledby="admin-report-title"
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg bg-card shadow-xl border border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 id="admin-report-title" className="font-heading text-xl font-bold text-foreground">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
            Loading report…
          </div>
        ) : error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : !rows || rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No rows returned.</p>
        ) : (
          <div className="overflow-x-auto border border-border rounded-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  {columns.map((c) => (
                    <th key={c} className="text-left px-3 py-2 font-semibold text-foreground whitespace-nowrap">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={idx} className="border-t border-border">
                    {columns.map((c) => (
                      <td key={c} className="px-3 py-2 text-foreground/90 whitespace-nowrap">
                        {r?.[c] == null ? '—' : String(r[c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

const ADMIN_ADD_ACTIONS = [
  { id: 'worker', label: 'Add Worker' },
  { id: 'species', label: 'Add Species' },
  { id: 'enclosure', label: 'Add Enclosure' },
  { id: 'animal', label: 'Add Animal' },
  { id: 'event', label: 'Add Event' },
  { id: 'ticket-type', label: 'Add Ticket Type' },
  { id: 'membership-type', label: 'Add Membership Type' },
  { id: 'gift-shop', label: 'Add Gift Shop' },
  { id: 'food-stand', label: 'Add Food Stand' },
]

const ADMIN_REMOVE_ACTIONS = [
  { id: 'species-remove', label: 'Remove Species' },
  { id: 'enclosure-remove', label: 'Remove Enclosure' },
  { id: 'animal-remove', label: 'Remove Animal' },
  { id: 'event-remove', label: 'Remove Event' },
  { id: 'ticket-type-remove', label: 'Remove Ticket Type' },
  { id: 'membership-type-remove', label: 'Remove Membership Type' },
  { id: 'gift-shop-remove', label: 'Remove Gift Shop' },
  { id: 'food-stand-remove', label: 'Remove Food Stand' },
  { id: 'worker-remove', label: 'Remove Worker' },
]

export default function AdminSection({ showTitle = true }) {
  const [species, setSpecies] = useState([])
  const [enclosures, setEnclosures] = useState([])
  const [animals, setAnimals] = useState([])
  const [ticketTypes, setTicketTypes] = useState([])
  const [membershipTypes, setMembershipTypes] = useState([])
  const [giftShops, setGiftShops] = useState([])
  const [foodStands, setFoodStands] = useState([])
  const [events, setEvents] = useState([])
  const [workers, setWorkers] = useState([])
  const [openModal, setOpenModal] = useState(null)
  const [addDropdownOpen, setAddDropdownOpen] = useState(false)
  const [removeDropdownOpen, setRemoveDropdownOpen] = useState(false)
  const [msg, setMsg] = useState(null)
  const [reports, setReports] = useState([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const [reportsError, setReportsError] = useState(null)
  const [openReportId, setOpenReportId] = useState(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState(null)
  const [reportColumns, setReportColumns] = useState([])
  const [reportRows, setReportRows] = useState([])
  const dropdownRef = useRef(null)
  const loadingRef = useRef({
    species: false,
    enclosures: false,
    animals: false,
    ticketTypes: false,
    membershipTypes: false,
    giftShops: false,
    foodStands: false,
    events: false,
    workers: false,
  })

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setAddDropdownOpen(false)
        setRemoveDropdownOpen(false)
      }
    }
    if (addDropdownOpen || removeDropdownOpen) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [addDropdownOpen, removeDropdownOpen])

  useEffect(() => {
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
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!openReportId) return
    let cancelled = false
    async function loadReport() {
      setReportLoading(true)
      setReportError(null)
      setReportColumns([])
      setReportRows([])
      try {
        const res = await api(`/api/admin/reports/${openReportId}`)
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
        const cols = Array.isArray(data?.columns) ? data.columns : []
        const rows = Array.isArray(data?.rows) ? data.rows : []
        if (!cancelled) {
          setReportColumns(cols)
          setReportRows(rows)
        }
      } catch (e) {
        if (!cancelled) setReportError(`Could not load report. ${e?.message || ''}`.trim())
      } finally {
        if (!cancelled) setReportLoading(false)
      }
    }
    loadReport()
    return () => { cancelled = true }
  }, [openReportId])

  async function loadSpecies({ force = false } = {}) {
    if (loadingRef.current.species) return
    if (!force && species.length > 0) return
    loadingRef.current.species = true
    try {
      const res = await api('/api/admin/species')
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setSpecies(Array.isArray(data) ? data : [])
      setMsg(null)
    } catch (e) {
      setSpecies([])
      setMsg({ type: 'error', text: `Could not load species. ${e?.message || ''}`.trim() })
    } finally {
      loadingRef.current.species = false
    }
  }

  async function loadEnclosures({ force = false } = {}) {
    if (loadingRef.current.enclosures) return
    if (!force && enclosures.length > 0) return
    loadingRef.current.enclosures = true
    try {
      const res = await api('/api/admin/enclosures')
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setEnclosures(Array.isArray(data) ? data : [])
      setMsg(null)
    } catch (e) {
      setEnclosures([])
      setMsg({ type: 'error', text: `Could not load enclosures. ${e?.message || ''}`.trim() })
    } finally {
      loadingRef.current.enclosures = false
    }
  }

  async function loadAnimals({ force = false } = {}) {
    if (loadingRef.current.animals) return
    if (!force && animals.length > 0) return
    loadingRef.current.animals = true
    try {
      const res = await api('/api/admin/animals')
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setAnimals(Array.isArray(data) ? data : [])
      setMsg(null)
    } catch (e) {
      setAnimals([])
      setMsg({ type: 'error', text: `Could not load animals. ${e?.message || ''}`.trim() })
    } finally {
      loadingRef.current.animals = false
    }
  }

  async function loadTicketTypes({ force = false } = {}) {
    if (loadingRef.current.ticketTypes) return
    if (!force && ticketTypes.length > 0) return
    loadingRef.current.ticketTypes = true
    try {
      const res = await api('/api/admin/ticket-types')
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setTicketTypes(Array.isArray(data) ? data : [])
      setMsg(null)
    } catch (e) {
      setTicketTypes([])
      setMsg({ type: 'error', text: `Could not load ticket types. ${e?.message || ''}`.trim() })
    } finally {
      loadingRef.current.ticketTypes = false
    }
  }

  async function loadMembershipTypes({ force = false } = {}) {
    if (loadingRef.current.membershipTypes) return
    if (!force && membershipTypes.length > 0) return
    loadingRef.current.membershipTypes = true
    try {
      const res = await api('/api/admin/membership-types')
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setMembershipTypes(Array.isArray(data) ? data : [])
      setMsg(null)
    } catch (e) {
      setMembershipTypes([])
      setMsg({ type: 'error', text: `Could not load membership types. ${e?.message || ''}`.trim() })
    } finally {
      loadingRef.current.membershipTypes = false
    }
  }

  async function loadGiftShops({ force = false } = {}) {
    if (loadingRef.current.giftShops) return
    if (!force && giftShops.length > 0) return
    loadingRef.current.giftShops = true
    try {
      const res = await api('/api/admin/gift-shops')
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setGiftShops(Array.isArray(data) ? data : [])
      setMsg(null)
    } catch (e) {
      setGiftShops([])
      setMsg({ type: 'error', text: `Could not load gift shops. ${e?.message || ''}`.trim() })
    } finally {
      loadingRef.current.giftShops = false
    }
  }

  async function loadFoodStands({ force = false } = {}) {
    if (loadingRef.current.foodStands) return
    if (!force && foodStands.length > 0) return
    loadingRef.current.foodStands = true
    try {
      const res = await api('/api/admin/food-stands')
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setFoodStands(Array.isArray(data) ? data : [])
      setMsg(null)
    } catch (e) {
      setFoodStands([])
      setMsg({ type: 'error', text: `Could not load food stands. ${e?.message || ''}`.trim() })
    } finally {
      loadingRef.current.foodStands = false
    }
  }

  async function loadEvents({ force = false } = {}) {
    if (loadingRef.current.events) return
    if (!force && events.length > 0) return
    loadingRef.current.events = true
    try {
      const res = await api('/api/admin/events')
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setEvents(Array.isArray(data) ? data : [])
      setMsg(null)
    } catch (e) {
      setEvents([])
      setMsg({ type: 'error', text: `Could not load events. ${e?.message || ''}`.trim() })
    } finally {
      loadingRef.current.events = false
    }
  }

  async function loadWorkers({ force = false } = {}) {
    if (loadingRef.current.workers) return
    if (!force && workers.length > 0) return
    loadingRef.current.workers = true
    try {
      const res = await api('/api/admin/workers')
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setWorkers(Array.isArray(data) ? data : [])
      setMsg(null)
    } catch (e) {
      setWorkers([])
      setMsg({ type: 'error', text: `Could not load workers. ${e?.message || ''}`.trim() })
    } finally {
      loadingRef.current.workers = false
    }
  }

  const reloadOptions = useCallback(async () => {
    try {
      await Promise.all([
        loadSpecies({ force: true }),
        loadEnclosures({ force: true }),
        loadAnimals({ force: true }),
        loadTicketTypes({ force: true }),
        loadMembershipTypes({ force: true }),
        loadGiftShops({ force: true }),
        loadFoodStands({ force: true }),
        loadEvents({ force: true }),
        loadWorkers({ force: true }),
      ])
    } catch {
      setMsg({ type: 'error', text: 'Failed to load admin options.' })
    }
  }, [])

  useEffect(() => {
    // Lazy-load only what's needed for the modal that was opened.
    if (!openModal) return

    if (openModal === 'animal') {
      loadSpecies()
      loadEnclosures()
      return
    }
    if (openModal === 'event') {
      loadEnclosures()
      return
    }

    if (openModal === 'animal-remove') return void loadAnimals()
    if (openModal === 'species-remove') return void loadSpecies()
    if (openModal === 'enclosure-remove') return void loadEnclosures()
    if (openModal === 'event-remove') return void loadEvents()
    if (openModal === 'ticket-type-remove') return void loadTicketTypes()
    if (openModal === 'membership-type-remove') return void loadMembershipTypes()
    if (openModal === 'gift-shop-remove') return void loadGiftShops()
    if (openModal === 'food-stand-remove') return void loadFoodStands()
    if (openModal === 'worker-remove') return void loadWorkers()
  }, [openModal])

  async function postForm(path, body) {
    const res = await api(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return { error: data.error || 'Failed' }
    return null
  }

  function openModalFromDropdown(id) {
    setOpenModal(id)
    setAddDropdownOpen(false)
    setRemoveDropdownOpen(false)
  }

  return (
    <section className="w-full">
      <div className="flex flex-col gap-2 w-full" ref={dropdownRef}>
        {showTitle && (
          <h2 className="font-heading text-xl font-bold text-foreground">Admin – Manage database</h2>
        )}
        {msg && <p className={msg.type === 'error' ? 'text-red-600 text-sm' : 'text-green-600 text-sm'}>{msg.text}</p>}
        <div className="flex flex-wrap items-start gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAddDropdownOpen((o) => !o)
                setRemoveDropdownOpen(false)
              }}
              className="inline-flex items-center gap-2 font-heading text-sm font-semibold tracking-wider px-4 py-3 rounded-sm border border-border bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              aria-expanded={addDropdownOpen}
              aria-haspopup="true"
            >
              <Plus size={18} aria-hidden />
              Add
              <ChevronDown size={16} className={`transition-transform ${addDropdownOpen ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {addDropdownOpen && (
              <div
                className="absolute top-full left-0 mt-1 min-w-[220px] py-1 rounded-sm border border-border bg-card shadow-lg z-10"
                role="menu"
              >
                {ADMIN_ADD_ACTIONS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    role="menuitem"
                    onClick={() => openModalFromDropdown(id)}
                    className="w-full text-left font-heading text-sm font-medium tracking-wider px-4 py-2.5 text-foreground hover:bg-muted transition-colors first:rounded-t-sm last:rounded-b-sm"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setRemoveDropdownOpen((o) => !o)
                setAddDropdownOpen(false)
              }}
              className="inline-flex items-center gap-2 font-heading text-sm font-semibold tracking-wider px-4 py-3 rounded-sm border border-border bg-destructive text-destructive-foreground hover:opacity-90 transition-opacity"
              aria-expanded={removeDropdownOpen}
              aria-haspopup="true"
            >
              <Trash2 size={18} aria-hidden />
              Remove
              <ChevronDown size={16} className={`transition-transform ${removeDropdownOpen ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {removeDropdownOpen && (
              <div
                className="absolute top-full left-0 mt-1 min-w-[220px] py-1 rounded-sm border border-border bg-card shadow-lg z-10"
                role="menu"
              >
                {ADMIN_REMOVE_ACTIONS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    role="menuitem"
                    onClick={() => openModalFromDropdown(id)}
                    className="w-full text-left font-heading text-sm font-medium tracking-wider px-4 py-2.5 text-foreground hover:bg-muted transition-colors first:rounded-t-sm last:rounded-b-sm"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 bg-card border border-border rounded-lg p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-heading text-base font-semibold text-foreground flex items-center gap-2">
                <BarChart3 size={18} aria-hidden />
                Reports
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                View built-in database reports.
              </p>
            </div>
          </div>

          <div className="mt-3">
            {reportsLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
                Loading report options…
              </div>
            ) : reportsError ? (
              <p className="text-sm text-red-600 dark:text-red-400">{reportsError}</p>
            ) : reports.length === 0 ? (
              <p className="text-sm text-muted-foreground">No reports available.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {reports.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setOpenReportId(r.id)}
                    className="text-left p-3 rounded-sm border border-border bg-background hover:bg-muted transition-colors"
                  >
                    <p className="font-heading text-sm font-semibold text-foreground">{r.label}</p>
                    {r.description && (
                      <p className="text-xs text-muted-foreground mt-1">{r.description}</p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ReportModal
        isOpen={Boolean(openReportId)}
        onClose={() => setOpenReportId(null)}
        title={reports.find((r) => r.id === openReportId)?.label || 'Report'}
        loading={reportLoading}
        error={reportError}
        columns={reportColumns}
        rows={reportRows}
      />

      <AddModal
        isOpen={openModal === 'species'}
        onClose={() => setOpenModal(null)}
        title="Add Species"
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          return postForm('/api/admin/species', {
            common_name: form.common_name?.value?.trim(),
            scientific_name: form.scientific_name?.value?.trim(),
            conservation_status: form.conservation_status?.value?.trim() || null,
            diet_type: form.diet_type?.value?.trim() || null,
          })
        }}
      >
        <Input label="Common name" name="common_name" required />
        <Input label="Scientific name" name="scientific_name" required />
        <Input label="Conservation status" name="conservation_status" />
        <Input label="Diet type" name="diet_type" />
      </AddModal>

      <AddModal
        isOpen={openModal === 'enclosure'}
        onClose={() => setOpenModal(null)}
        title="Add Enclosure"
        onSubmit={async (e) => {
          const form = e.target
          return postForm('/api/admin/enclosures', {
            name: form.name?.value?.trim(),
            enclosure_type: form.enclosure_type?.value?.trim() || null,
            capacity: form.capacity?.value ? Number(form.capacity.value) : null,
            current_occupancy: form.current_occupancy?.value ? Number(form.current_occupancy.value) : null,
            location_zone: form.location_zone?.value?.trim() || null,
            maintenance_cost: form.maintenance_cost?.value ? Number(form.maintenance_cost.value) : null,
          })
        }}
      >
        <Input label="Name" name="name" required />
        <Input label="Enclosure type" name="enclosure_type" required />
        <Input label="Capacity" name="capacity" type="number" required />
        <Input label="Current occupancy" name="current_occupancy" type="number" />
        <Input label="Location zone" name="location_zone" required />
        <Input label="Maintenance cost" name="maintenance_cost" type="number" step="0.01" required />
      </AddModal>

      <AddModal
        isOpen={openModal === 'animal'}
        onClose={() => setOpenModal(null)}
        title="Add Animal"
        onSubmit={async (e) => {
          const form = e.target
          const sid = form.species_id?.value
          const sp = species.find((s) => String(s.species_id) === String(sid))
          return postForm('/api/admin/animals', {
            enclosure_id: form.enclosure_id?.value,
            name: form.name?.value?.trim(),
            common_name: sp?.common_name?.trim() || null,
            scientific_name: sp?.scientific_name?.trim() || null,
            birth_date: form.birth_date?.value || null,
            sex: form.sex?.value?.trim() || null,
            health_status: form.health_status?.value?.trim() || null,
            weight: form.weight?.value ? Number(form.weight.value) : null,
          })
        }}
      >
        <Select label="Species" name="species_id" required options={species} valueKey="species_id" labelKey="common_name" />
        {species.length === 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            No species in the database yet. Use &quot;Add Species&quot; first, then open &quot;Add Animal&quot; again.
          </p>
        )}
        <Select label="Enclosure" name="enclosure_id" required options={enclosures} valueKey="enclosure_id" labelKey="name" />
        <Input label="Name" name="name" required />
        <Input label="Birth date" name="birth_date" type="date" />
        <Input label="Sex" name="sex" placeholder="e.g. M, F" />
        <Input label="Health status" name="health_status" />
        <Input label="Weight" name="weight" type="number" step="0.01" />
      </AddModal>

      <AddModal
        isOpen={openModal === 'animal-remove'}
        onClose={() => setOpenModal(null)}
        title="Remove Animal"
        onSuccess={reloadOptions}
        submitLabel="Remove"
        successText="Removed successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const animalId = form.animal_id?.value
          if (!animalId) return { error: 'Select an animal to remove.' }
          const res = await api(`/api/admin/animals/${animalId}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to delete animal' }
          return null
        }}
      >
        <Select
          label="Animal"
          name="animal_id"
          required
          options={animals.map((a) => ({
            id: a.animal_id,
            name: `${a.name} (ID ${a.animal_id}) — ${a.common_name || 'Unknown species'} @ ${a.enclosure_name || 'Unknown enclosure'}`,
          }))}
        />
        {animals.length === 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            No animals found to remove.
          </p>
        )}
      </AddModal>

      <AddModal
        isOpen={openModal === 'species-remove'}
        onClose={() => setOpenModal(null)}
        title="Remove Species"
        onSuccess={reloadOptions}
        submitLabel="Remove"
        successText="Removed successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.species_id?.value
          if (!id) return { error: 'Select a species to remove.' }
          const res = await api(`/api/admin/species/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to delete species' }
          return null
        }}
      >
        <Select label="Species" name="species_id" required options={species} valueKey="species_id" labelKey="common_name" />
        {species.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No species found to remove.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'enclosure-remove'}
        onClose={() => setOpenModal(null)}
        title="Remove Enclosure"
        onSuccess={reloadOptions}
        submitLabel="Remove"
        successText="Removed successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.enclosure_id?.value
          if (!id) return { error: 'Select an enclosure to remove.' }
          const res = await api(`/api/admin/enclosures/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to delete enclosure' }
          return null
        }}
      >
        <Select label="Enclosure" name="enclosure_id" required options={enclosures} valueKey="enclosure_id" labelKey="name" />
        <p className="text-xs text-muted-foreground">Note: enclosures with animals/events/workers cannot be removed.</p>
      </AddModal>

      <AddModal
        isOpen={openModal === 'event-remove'}
        onClose={() => setOpenModal(null)}
        title="Remove Event"
        onSuccess={reloadOptions}
        submitLabel="Remove"
        successText="Removed successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.event_id?.value
          if (!id) return { error: 'Select an event to remove.' }
          const res = await api(`/api/admin/events/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to delete event' }
          return null
        }}
      >
        <Select
          label="Event"
          name="event_id"
          required
          options={events.map((ev) => ({
            id: ev.event_id,
            name: `${ev.name} (ID ${ev.event_id}) — ${ev.enclosure_name || 'Unknown enclosure'}`,
          }))}
        />
        {events.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No events found to remove.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'ticket-type-remove'}
        onClose={() => setOpenModal(null)}
        title="Remove Ticket Type"
        onSuccess={reloadOptions}
        submitLabel="Remove"
        successText="Removed successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.ticket_type_id?.value
          if (!id) return { error: 'Select a ticket type to remove.' }
          const res = await api(`/api/admin/ticket-types/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to delete ticket type' }
          return null
        }}
      >
        <Select
          label="Ticket type"
          name="ticket_type_id"
          required
          options={ticketTypes.map((t) => ({
            id: t.ticket_type_id,
            name: `${t.name} (ID ${t.ticket_type_id})`,
          }))}
        />
        {ticketTypes.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No ticket types found to remove.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'membership-type-remove'}
        onClose={() => setOpenModal(null)}
        title="Remove Membership Type"
        onSuccess={reloadOptions}
        submitLabel="Remove"
        successText="Removed successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.membership_type_id?.value
          if (!id) return { error: 'Select a membership type to remove.' }
          const res = await api(`/api/admin/membership-types/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to delete membership type' }
          return null
        }}
      >
        <Select
          label="Membership type"
          name="membership_type_id"
          required
          options={membershipTypes.map((m) => ({
            id: m.membership_type_id,
            name: `${m.name} (ID ${m.membership_type_id})`,
          }))}
        />
        {membershipTypes.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No membership types found to remove.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'gift-shop-remove'}
        onClose={() => setOpenModal(null)}
        title="Remove Gift Shop"
        onSuccess={reloadOptions}
        submitLabel="Remove"
        successText="Removed successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.gift_shop_id?.value
          if (!id) return { error: 'Select a gift shop to remove.' }
          const res = await api(`/api/admin/gift-shops/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to delete gift shop' }
          return null
        }}
      >
        <Select
          label="Gift shop"
          name="gift_shop_id"
          required
          options={giftShops.map((g) => ({
            id: g.gift_shop_id,
            name: `${g.name} (ID ${g.gift_shop_id})`,
          }))}
        />
        {giftShops.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No gift shops found to remove.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'food-stand-remove'}
        onClose={() => setOpenModal(null)}
        title="Remove Food Stand"
        onSuccess={reloadOptions}
        submitLabel="Remove"
        successText="Removed successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.food_stand_id?.value
          if (!id) return { error: 'Select a food stand to remove.' }
          const res = await api(`/api/admin/food-stands/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to delete food stand' }
          return null
        }}
      >
        <Select
          label="Food stand"
          name="food_stand_id"
          required
          options={foodStands.map((f) => ({
            id: f.food_stand_id,
            name: `${f.name} (ID ${f.food_stand_id})`,
          }))}
        />
        {foodStands.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No food stands found to remove.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'worker-remove'}
        onClose={() => setOpenModal(null)}
        title="Remove Worker"
        onSuccess={reloadOptions}
        submitLabel="Remove"
        successText="Removed successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.worker_id?.value
          if (!id) return { error: 'Select a worker to remove.' }
          const res = await api(`/api/admin/workers/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to delete worker' }
          return null
        }}
      >
        <Select
          label="Worker"
          name="worker_id"
          required
          options={workers.map((w) => ({
            id: w.worker_id,
            name: `${w.first_name} ${w.last_name} (ID ${w.worker_id}) — ${w.role}`,
          }))}
        />
        <p className="text-xs text-muted-foreground">Note: workers referenced by transactions/vet records/feeding schedules may not be removable.</p>
      </AddModal>

      <AddModal
        isOpen={openModal === 'event'}
        onClose={() => setOpenModal(null)}
        title="Add Event"
        onSubmit={async (e) => {
          const form = e.target
          return postForm('/api/admin/events', {
            enclosure_id: form.enclosure_id?.value,
            name: form.name?.value?.trim(),
            description: form.description?.value?.trim() || null,
            event_datetime: form.event_datetime?.value || null,
            duration_minutes: form.duration_minutes?.value ? Number(form.duration_minutes.value) : null,
          })
        }}
      >
        <Select label="Enclosure" name="enclosure_id" required options={enclosures} valueKey="enclosure_id" labelKey="name" />
        <Input label="Name" name="name" required />
        <Input label="Description" name="description" />
        <Input label="Event date & time" name="event_datetime" type="datetime-local" required />
        <Input label="Duration (minutes)" name="duration_minutes" type="number" required />
      </AddModal>

      <AddModal
        isOpen={openModal === 'ticket-type'}
        onClose={() => setOpenModal(null)}
        title="Add Ticket Type"
        onSubmit={async (e) => {
          const form = e.target
          return postForm('/api/admin/ticket-types', {
            name: form.name?.value?.trim(),
            price: form.price?.value ? Number(form.price.value) : null,
            valid_days: form.valid_days?.value ? Number(form.valid_days.value) : null,
            description: form.description?.value?.trim() || null,
          })
        }}
      >
        <Input label="Name" name="name" required />
        <Input label="Price" name="price" type="number" step="0.01" />
        <Input label="Valid days" name="valid_days" type="number" />
        <Input label="Description" name="description" />
      </AddModal>

      <AddModal
        isOpen={openModal === 'membership-type'}
        onClose={() => setOpenModal(null)}
        title="Add Membership Type"
        onSubmit={async (e) => {
          const form = e.target
          return postForm('/api/admin/membership-types', {
            name: form.name?.value?.trim(),
            price: form.price?.value ? Number(form.price.value) : null,
            duration_months: form.duration_months?.value ? Number(form.duration_months.value) : null,
            benefits: form.benefits?.value?.trim() || null,
          })
        }}
      >
        <Input label="Name" name="name" required />
        <Input label="Price" name="price" type="number" step="0.01" />
        <Input label="Duration (months)" name="duration_months" type="number" />
        <Input label="Benefits" name="benefits" />
      </AddModal>

      <AddModal
        isOpen={openModal === 'gift-shop'}
        onClose={() => setOpenModal(null)}
        title="Add Gift Shop"
        onSubmit={async (e) => {
          const form = e.target
          return postForm('/api/admin/gift-shops', {
            name: form.name?.value?.trim(),
            location: form.location?.value?.trim() || null,
            opening_time: form.opening_time?.value || null,
            closing_time: form.closing_time?.value || null,
          })
        }}
      >
        <Input label="Name" name="name" required />
        <Input label="Location" name="location" required />
        <Input label="Opening time" name="opening_time" type="time" required />
        <Input label="Closing time" name="closing_time" type="time" required />
      </AddModal>

      <AddModal
        isOpen={openModal === 'food-stand'}
        onClose={() => setOpenModal(null)}
        title="Add Food Stand"
        onSubmit={async (e) => {
          const form = e.target
          return postForm('/api/admin/food-stands', {
            name: form.name?.value?.trim(),
            location: form.location?.value?.trim() || null,
            opening_time: form.opening_time?.value || null,
            closing_time: form.closing_time?.value || null,
          })
        }}
      >
        <Input label="Name" name="name" required />
        <Input label="Location" name="location" required />
        <Input label="Opening time" name="opening_time" type="time" required />
        <Input label="Closing time" name="closing_time" type="time" required />
      </AddModal>

      <AddModal
        isOpen={openModal === 'worker'}
        onClose={() => setOpenModal(null)}
        title="Add Worker"
        onSubmit={async (e) => {
          const form = e.target
          return postForm('/api/admin/workers', {
            first_name: form.first_name?.value?.trim(),
            last_name: form.last_name?.value?.trim(),
            email: form.email?.value?.trim(),
            role: form.role?.value?.trim() || 'worker',
            hire_date: form.hire_date?.value || null,
            salary: form.salary?.value ? Number(form.salary.value) : null,
            phone: form.phone?.value?.trim() || null,
            username: form.username?.value?.trim(),
            password: form.password?.value,
          })
        }}
      >
        <Input label="First name" name="first_name" required />
        <Input label="Last name" name="last_name" required />
        <Input label="Email (login)" name="email" type="email" required />
        <div className="flex flex-col gap-1">
          <label htmlFor="worker_role" className="text-sm font-medium text-foreground">Role</label>
          <select id="worker_role" name="role" className="border border-border rounded px-3 py-2 text-foreground bg-background">
            <option value="worker">Worker</option>
            <option value="vet">Veterinarian</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <Input label="Hire date" name="hire_date" type="date" required />
        <Input label="Salary" name="salary" type="number" step="0.01" required />
        <Input label="Phone" name="phone" />
        <Input label="Username (login)" name="username" required />
        <Input label="Password" name="password" type="password" required />
      </AddModal>
    </section>
  )
}
