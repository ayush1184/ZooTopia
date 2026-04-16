import { useState, useEffect, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronDown, ChevronUp, Plus, Trash2, Edit2, X, Check } from 'lucide-react'
import { apiUrl } from '../apiBase'
import Swal from 'sweetalert2'

const HEALTH_STATUS_COLORS = {
  healthy: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  sick: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  injured: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  'under observation': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  recovering: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
}

function healthBadgeClass(status) {
  const key = String(status ?? '').toLowerCase()
  return HEALTH_STATUS_COLORS[key] || 'bg-muted text-muted-foreground'
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const m = String(dateStr).match(/(\d{4})-(\d{2})-(\d{2})/)
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }
  return String(dateStr)
}

// ── Animals Tab ──────────────────────────────────────────────────────────────

function AddRecordForm({ animalId, onSaved }) {
  const [form, setForm] = useState({ visit_date: '', diagnosis: '', treatment: '', notes: '', cost: '', isUnderTreatment: false })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(apiUrl(`/api/vet/animals/${animalId}/records`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          visit_date: form.visit_date,
          diagnosis: form.diagnosis,
          treatment: form.treatment || null,
          notes: form.notes || null,
          cost: form.cost !== '' ? Number(form.cost) : null,
          isUnderTreatment: form.isUnderTreatment,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || 'Failed to save'); return }
      setForm({ visit_date: '', diagnosis: '', treatment: '', notes: '', cost: '', isUnderTreatment: false })
      onSaved?.()
    } catch {
      setError('Unable to reach server.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border border-border rounded-sm p-4 bg-background flex flex-col gap-3">
      <p className="text-sm font-semibold text-foreground">Add vet record</p>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Visit date *</label>
          <input
            type="date"
            value={form.visit_date}
            onChange={e => setForm(f => ({ ...f, visit_date: e.target.value }))}
            className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Cost ($)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.cost}
            onChange={e => setForm(f => ({ ...f, cost: e.target.value }))}
            className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
            placeholder="0.00"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Diagnosis *</label>
        <input
          type="text"
          value={form.diagnosis}
          onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))}
          className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
          placeholder="e.g. Routine check-up"
          required
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Treatment</label>
        <input
          type="text"
          value={form.treatment}
          onChange={e => setForm(f => ({ ...f, treatment: e.target.value }))}
          className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
          placeholder="e.g. Antibiotics"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Notes</label>
        <textarea
          value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm resize-none"
          rows={2}
          placeholder="Additional observations…"
        />
      </div>
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={form.isUnderTreatment}
          onChange={e => setForm(f => ({ ...f, isUnderTreatment: e.target.checked }))}
          className="w-4 h-4 accent-primary"
        />
        <span className="text-xs font-medium text-foreground">
          Animal is under active treatment
          <span className="ml-1 text-muted-foreground">(moves status from Sick → Under observation)</span>
        </span>
      </label>
      <button
        type="submit"
        disabled={saving}
        className="self-start font-heading text-xs font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save record'}
      </button>
    </form>
  )
}

function UpdateHealthForm({ animalId, currentStatus, onUpdated }) {
  const [status, setStatus] = useState(currentStatus || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)
    try {
      const res = await fetch(apiUrl(`/api/vet/animals/${animalId}/health`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ health_status: status }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || 'Failed to update'); return }
      setSuccess(true)
      onUpdated?.(status)
      setTimeout(() => setSuccess(false), 2000)
    } catch {
      setError('Unable to reach server.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2 mt-3">
      <div className="flex-1">
        <label className="block text-xs font-medium text-muted-foreground mb-1">Update health status</label>
        <select
          value={status}
          onChange={e => setStatus(e.target.value)}
          className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
          required
        >
          <option value="">Select status…</option>
          <option value="Healthy">Healthy</option>
          <option value="Sick">Sick</option>
          <option value="Injured">Injured</option>
          <option value="Under observation">Under observation</option>
          <option value="Recovering">Recovering</option>
        </select>
      </div>
      <button
        type="submit"
        disabled={saving || !status}
        className="font-heading text-xs font-semibold tracking-wider px-3 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
      >
        {saving ? 'Saving…' : success ? 'Updated!' : 'Update'}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </form>
  )
}

function AnimalRow({ animal, onHealthUpdated }) {
  const [expanded, setExpanded] = useState(false)
  const [records, setRecords] = useState(null)
  const [recordsLoading, setRecordsLoading] = useState(false)
  const [recordsError, setRecordsError] = useState(null)
  const [currentHealth, setCurrentHealth] = useState(animal.health_status)
  const [deletingId, setDeletingId] = useState(null)

  async function loadRecords() {
    setRecordsLoading(true)
    setRecordsError(null)
    try {
      const res = await fetch(apiUrl(`/api/vet/animals/${animal.animal_id}/records`), { credentials: 'include' })
      const data = await res.json().catch(() => [])
      if (!res.ok) { setRecordsError(data.error || 'Failed to load'); return }
      setRecords(Array.isArray(data) ? data : [])
    } catch {
      setRecordsError('Unable to reach server.')
    } finally {
      setRecordsLoading(false)
    }
  }

  function toggle() {
    if (!expanded && records === null) loadRecords()
    setExpanded(v => !v)
  }

  async function deleteRecord(id) {
    const confirmed = await Swal.fire({
      title: 'Are you sure you want to delete this record?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#30d64174',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Delete'
    })
    if(!confirmed) return
    setDeletingId(id)
    try {
      await fetch(apiUrl(`/api/vet/records/${id}`), { method: 'DELETE', credentials: 'include' })
      setRecords(r => r.filter(x => x.vet_record_id !== id))
    } catch {
      // ignore
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="border border-border rounded-sm overflow-hidden">
      <button
        type="button"
        onClick={toggle}
        className="w-full flex items-center justify-between px-4 py-3 bg-card hover:bg-muted transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-medium text-foreground truncate">{animal.name}</span>
          <span className="text-xs text-muted-foreground hidden sm:inline truncate">{animal.species_name}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${healthBadgeClass(currentHealth)}`}>
            {currentHealth || 'Unknown'}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0 ml-2">
          <span className="text-xs text-muted-foreground hidden md:inline">
            Last visit: {formatDate(animal.last_vet_visit)}
          </span>
          <span className="text-xs text-muted-foreground">
            {animal.vet_record_count} record{animal.vet_record_count !== 1 ? 's' : ''}
          </span>
          {expanded ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 bg-card border-t border-border">
          <div className="pt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span>Enclosure: <span className="text-foreground">{animal.enclosure_name}</span></span>
            <span>Zone: <span className="text-foreground">{animal.location_zone || '—'}</span></span>
            <span>Sex: <span className="text-foreground">{animal.sex || '—'}</span></span>
            <span>Weight: <span className="text-foreground">{animal.weight != null ? `${animal.weight} kg` : '—'}</span></span>
          </div>

          <UpdateHealthForm
            animalId={animal.animal_id}
            currentStatus={currentHealth}
            onUpdated={(s) => { setCurrentHealth(s); onHealthUpdated?.(animal.animal_id, s) }}
          />

          <div className="mt-4">
            <p className="text-sm font-semibold text-foreground mb-2">Vet records</p>
            {recordsLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                Loading…
              </div>
            ) : recordsError ? (
              <p className="text-sm text-red-600">{recordsError}</p>
            ) : records && records.length === 0 ? (
              <p className="text-sm text-muted-foreground">No vet records yet.</p>
            ) : records ? (
              <div className="flex flex-col gap-2">
                {records.map(r => (
                  <div key={r.vet_record_id} className="p-3 rounded-sm border border-border bg-background text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-foreground">{formatDate(r.visit_date)}</span>
                          {(r.first_name || r.last_name) && (
                            <span className="text-xs text-muted-foreground">by {r.first_name} {r.last_name}</span>
                          )}
                          {r.cost != null && (
                            <span className="text-xs text-muted-foreground">${Number(r.cost).toFixed(2)}</span>
                          )}
                        </div>
                        <p className="mt-1 text-foreground">{r.diagnosis}</p>
                        {r.treatment && <p className="text-muted-foreground">Treatment: {r.treatment}</p>}
                        {r.notes && <p className="text-muted-foreground italic">{r.notes}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteRecord(r.vet_record_id)}
                        disabled={deletingId === r.vet_record_id}
                        className="shrink-0 p-1.5 text-muted-foreground hover:text-red-600 transition-colors disabled:opacity-40"
                        aria-label="Delete record"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            <AddRecordForm animalId={animal.animal_id} onSaved={loadRecords} />
          </div>
        </div>
      )}
    </div>
  )
}

function AnimalsTab() {
  const [animals, setAnimals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // all | healthy | sick | injured | under observation | recovering | unknown

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const res = await fetch(apiUrl('/api/vet/animals'), { credentials: 'include' })
        const data = await res.json().catch(() => [])
        if (cancelled) return
        if (!res.ok) { setError(data.error || 'Failed to load'); return }
        setAnimals(Array.isArray(data) ? data : [])
      } catch {
        if (!cancelled) setError('Unable to reach server.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const filtered = animals.filter((a) => {
    const q = filter.trim().toLowerCase()
    const matchesQuery = !q
      ? true
      : (
          a.name?.toLowerCase().includes(q) ||
          a.species_name?.toLowerCase().includes(q)
        )

    const hs = String(a.health_status ?? '').trim().toLowerCase()
    const matchesStatus = statusFilter === 'all'
      ? true
      : statusFilter === 'unknown'
        ? !hs
        : hs === statusFilter

    return matchesQuery && matchesStatus
  })

  if (loading) return (
    <div className="flex items-center gap-2 py-8 text-muted-foreground">
      <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      Loading animals…
    </div>
  )

  if (error) return <p className="py-8 text-red-600">{error}</p>

  return (
    <div>
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          type="text"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          className="w-full sm:flex-1 sm:max-w-sm px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
          placeholder="Search by animal name or species…"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-56 px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
          aria-label="Filter animals by health status"
        >
          <option value="all">All health statuses</option>
          <option value="healthy">Healthy</option>
          <option value="sick">Sick</option>
          <option value="injured">Injured</option>
          <option value="under observation">Under observation</option>
          <option value="recovering">Recovering</option>
          <option value="unknown">Unknown</option>
        </select>
        <span className="text-sm text-muted-foreground shrink-0">{filtered.length} animal{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {filtered.length === 0 ? (
        <p className="text-muted-foreground">No animals match your filter.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map(animal => (
            <AnimalRow key={animal.animal_id} animal={animal} />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Feeding Schedules Tab ────────────────────────────────────────────────────

function FeedingSchedulesTab() {
  const [schedules, setSchedules] = useState([])
  const [animals, setAnimals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ animal_id: '', feeding_time: '', food_type: '', quantity: '', frequency: '' })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const loadSchedules = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/vet/feeding-schedules'), { credentials: 'include' })
      const data = await res.json().catch(() => [])
      if (!res.ok) { setError(data.error || 'Failed to load'); return }
      setSchedules(Array.isArray(data) ? data : [])
    } catch {
      setError('Unable to reach server.')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [sRes, aRes] = await Promise.all([
          fetch(apiUrl('/api/vet/feeding-schedules'), { credentials: 'include' }),
          fetch(apiUrl('/api/vet/animals'), { credentials: 'include' }),
        ])
        const [sData, aData] = await Promise.all([sRes.json().catch(() => []), aRes.json().catch(() => [])])
        if (cancelled) return
        setSchedules(Array.isArray(sData) ? sData : [])
        setAnimals(Array.isArray(aData) ? aData : [])
      } catch {
        if (!cancelled) setError('Unable to reach server.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  async function handleAdd(e) {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    try {
      const res = await fetch(apiUrl('/api/vet/feeding-schedules'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          animal_id: Number(form.animal_id),
          feeding_time: form.feeding_time,
          food_type: form.food_type,
          quantity: form.quantity !== '' ? Number(form.quantity) : null,
          frequency: form.frequency,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setSaveError(data.error || 'Failed to save'); return }
      setForm({ animal_id: '', feeding_time: '', food_type: '', quantity: '', frequency: '' })
      setShowForm(false)
      await loadSchedules()
    } catch {
      setSaveError('Unable to reach server.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteSchedule(id) {
    const confirmed = await Swal.fire({
      title: 'Are you sure you want to delete this feeding schedule?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#30d64174',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Delete'
    })
    if (!confirmed) return
    setDeletingId(id)
    try {
      await fetch(apiUrl(`/api/vet/feeding-schedules/${id}`), { method: 'DELETE', credentials: 'include' })
      setSchedules(s => s.filter(x => x.feeding_schedule_id !== id))
    } catch {
      // ignore
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) return (
    <div className="flex items-center gap-2 py-8 text-muted-foreground">
      <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      Loading schedules…
    </div>
  )

  if (error) return <p className="py-8 text-red-600">{error}</p>

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{schedules.length} schedule{schedules.length !== 1 ? 's' : ''}</span>
        <button
          type="button"
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-1.5 font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90"
        >
          <Plus size={16} />
          Add schedule
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="mb-6 border border-border rounded-sm p-4 bg-background flex flex-col gap-3">
          <p className="text-sm font-semibold text-foreground">New feeding schedule</p>
          {saveError && <p className="text-sm text-red-600">{saveError}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-muted-foreground mb-1">Animal *</label>
              <select
                value={form.animal_id}
                onChange={e => setForm(f => ({ ...f, animal_id: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
                required
              >
                <option value="">Select animal…</option>
                {animals.map(a => (
                  <option key={a.animal_id} value={a.animal_id}>{a.name} ({a.species_name})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Feeding time *</label>
              <input
                type="time"
                value={form.feeding_time}
                onChange={e => setForm(f => ({ ...f, feeding_time: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Frequency *</label>
              <select
                value={form.frequency}
                onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
                required
              >
                <option value="">Select…</option>
                <option value="Daily">Daily</option>
                <option value="Twice daily">Twice daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Bi-weekly">Bi-weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Food type *</label>
              <input
                type="text"
                value={form.food_type}
                onChange={e => setForm(f => ({ ...f, food_type: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
                placeholder="e.g. Hay, Meat"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Quantity (kg)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={form.quantity}
                onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-sm border border-border bg-card text-foreground text-sm"
                placeholder="0.0"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="font-heading text-xs font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save schedule'}
            </button>
            <button
              type="button"
              onClick={() => { setShowForm(false); setSaveError(null) }}
              className="font-heading text-xs font-semibold tracking-wider px-4 py-2 rounded-sm border border-border text-foreground hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {schedules.length === 0 ? (
        <p className="text-muted-foreground">No feeding schedules found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-2 pr-4 font-medium text-muted-foreground">Animal</th>
                <th className="py-2 pr-4 font-medium text-muted-foreground">Food type</th>
                <th className="py-2 pr-4 font-medium text-muted-foreground">Time</th>
                <th className="py-2 pr-4 font-medium text-muted-foreground">Frequency</th>
                <th className="py-2 pr-4 font-medium text-muted-foreground">Qty (kg)</th>
                <th className="py-2 pr-4 font-medium text-muted-foreground">Assigned to</th>
                <th className="py-2 font-medium text-muted-foreground"></th>
              </tr>
            </thead>
            <tbody>
              {schedules.map(s => (
                <tr key={s.feeding_schedule_id} className="border-b border-border last:border-0">
                  <td className="py-2.5 pr-4 text-foreground font-medium">
                    {s.animal_name}
                    <span className="block text-xs text-muted-foreground font-normal">{s.species_name}</span>
                  </td>
                  <td className="py-2.5 pr-4 text-foreground">{s.food_type}</td>
                  <td className="py-2.5 pr-4 text-foreground">{s.feeding_time}</td>
                  <td className="py-2.5 pr-4 text-foreground">{s.frequency}</td>
                  <td className="py-2.5 pr-4 text-foreground">{s.quantity != null ? s.quantity : '—'}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">
                    {s.first_name ? `${s.first_name} ${s.last_name}` : '—'}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => deleteSchedule(s.feeding_schedule_id)}
                      disabled={deletingId === s.feeding_schedule_id}
                      className="p-1.5 text-muted-foreground hover:text-red-600 transition-colors disabled:opacity-40"
                      aria-label="Delete schedule"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Sick Reports Tab ─────────────────────────────────────────────────────────

function SickReportsTab() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    fetch(apiUrl('/api/vet/sick-reports'), { credentials: 'include' })
      .then(r => r.json())
      .then(data => { if (!cancelled) setReports(Array.isArray(data) ? data : []) })
      .catch(() => { if (!cancelled) setError('Unable to load sick reports.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  if (loading) return (
    <div className="flex items-center gap-2 py-8 text-muted-foreground text-sm">
      <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      Loading sick reports…
    </div>
  )
  if (error) return <p className="py-8 text-sm text-red-600">{error}</p>

  return (
    <div>
      <p className="text-sm text-muted-foreground mb-4">
        {reports.length} pending report{reports.length !== 1 ? 's' : ''} from zookeepers
      </p>
      {reports.length === 0 ? (
        <p className="text-muted-foreground text-sm">No pending sick reports.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {reports.map(r => (
            <div key={r.sick_report_id} className="border border-border rounded-sm p-4 bg-card">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <span className="font-medium text-foreground">{r.animal_name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{r.species_name}</span>
                  <span className={`ml-2 text-xs px-2 py-0.5 rounded-full font-medium ${healthBadgeClass(r.health_status)}`}>
                    {r.health_status || 'Unknown'}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground shrink-0">
                  {r.reported_at ? formatDate(String(r.reported_at)) : '—'}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Reported by: <span className="text-foreground">{r.reporter_first_name} {r.reporter_last_name}</span>
              </p>
              {r.notes && <p className="mt-2 text-sm text-foreground/80 italic">"{r.notes}"</p>}
              <p className="mt-2 text-xs text-muted-foreground">
                Go to <span className="font-medium text-foreground">Animals &amp; Health</span> → expand the animal → add a vet record to begin treatment. Mark the animal <span className="font-medium text-foreground">Healthy</span> when done to notify the zookeeper.
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function VetDashboard() {
  const [tab, setTab] = useState('animals')
  const [searchParams] = useSearchParams()
  const [profile, setProfile] = useState(null)
  const [authError, setAuthError] = useState(false)

  useEffect(() => {
    const t = searchParams.get('tab')
    if (t) setTab(t)
  }, [searchParams])

  useEffect(() => {
    fetch(apiUrl('/api/me'), { credentials: 'include' })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        if (d.role !== 'vet' && d.role !== 'admin') setAuthError(true)
        else setProfile(d)
      })
      .catch(() => setAuthError(true))
  }, [])

  if (authError) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">Access denied</h2>
          <p className="text-muted-foreground mb-4">This dashboard is only available to veterinarians and administrators.</p>
          <Link to="/" className="inline-block font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90">
            Go to home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold text-foreground">Veterinarian Dashboard</h1>
        {profile && (
          <p className="text-muted-foreground mt-1">
            Welcome, {profile.first_name} {profile.last_name}
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium capitalize">{profile.role}</span>
          </p>
        )}
      </div>

      <div className="flex border-b border-border mb-6">
        <button
          type="button"
          onClick={() => setTab('animals')}
          className={`font-heading text-sm font-semibold tracking-wider px-5 py-3 border-b-2 transition-colors ${
            tab === 'animals'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Animals & Health
        </button>
        <button
          type="button"
          onClick={() => setTab('feeding')}
          className={`font-heading text-sm font-semibold tracking-wider px-5 py-3 border-b-2 transition-colors ${
            tab === 'feeding'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Feeding Schedules
        </button>
        <button
          type="button"
          onClick={() => setTab('sickReports')}
          className={`font-heading text-sm font-semibold tracking-wider px-5 py-3 border-b-2 transition-colors ${
            tab === 'sickReports'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Sick Reports
        </button>
      </div>

      {tab === 'animals' && <AnimalsTab />}
      {tab === 'feeding' && <FeedingSchedulesTab />}
      {tab === 'sickReports' && <SickReportsTab />}
    </div>
  )
}
