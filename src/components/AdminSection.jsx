import { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { X, Plus, Trash2, ChevronDown, BarChart3 } from 'lucide-react'
import { apiUrl } from '../apiBase'

const api = (path, options = {}) =>
  fetch(apiUrl(path), { ...options, credentials: 'include' })

function dateOnly(value) {
  if (!value) return ''
  const s = String(value)
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[1]}-${m[2]}-${m[3]}` : ''
}

function timeHHMM(value) {
  if (!value) return ''
  const s = String(value).trim()
  const m = s.match(/(\d{2}):(\d{2})/)
  return m ? `${m[1]}:${m[2]}` : ''
}

function datetimeLocalValue(value) {
  if (!value) return ''
  const s = String(value).trim()
  // Accept either "YYYY-MM-DDTHH:MM", "YYYY-MM-DD HH:MM:SS", or ISO strings.
  const m = s.match(/(\d{4}-\d{2}-\d{2})[T\s](\d{2}):(\d{2})/)
  return m ? `${m[1]}T${m[2]}:${m[3]}` : ''
}

function AddModal({ isOpen, onClose, title, children, onSubmit, onSuccess, onToast, submitLabel = 'Add', successText = 'Saved successfully.', submitClassName, confirmMessage = '' }) {
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingForm, setPendingForm] = useState(null)

  useEffect(() => {
    const handleEscape = (e) => e.key === 'Escape' && onClose()
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
      setMessage(null)
      setConfirmOpen(false)
      setPendingForm(null)
    }
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  async function performSubmit(formEl) {
    setMessage(null)
    setSubmitting(true)
    try {
      const result = await onSubmit({ target: formEl })
      if (result?.error) {
        setMessage({ type: 'error', text: result.error })
      } else {
        setMessage({ type: 'success', text: successText })
        formEl.reset()
        onSuccess?.()
        onToast?.({ type: 'success', text: successText })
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

  async function handleSubmit(e) {
    e.preventDefault()
    const formEl = e.target
    if (confirmMessage) {
      setPendingForm(formEl)
      setConfirmOpen(true)
      return
    }
    await performSubmit(formEl)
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
      {confirmOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmOpen(false)} aria-hidden="true" />
          <div className="relative w-full max-w-sm rounded-lg bg-card shadow-xl border border-border p-5">
            <h3 className="font-heading text-lg font-bold text-foreground">Confirm action</h3>
            <p className="mt-2 text-sm text-muted-foreground">{confirmMessage}</p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-3 py-2 text-sm rounded-sm border border-border text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!pendingForm) return
                  setConfirmOpen(false)
                  await performSubmit(pendingForm)
                }}
                className="px-3 py-2 text-sm rounded-sm bg-destructive text-destructive-foreground hover:opacity-90"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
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

const ADMIN_EDIT_ACTIONS = [
  { id: 'species-edit', label: 'Edit Species' },
  { id: 'enclosure-edit', label: 'Edit Enclosure' },
  { id: 'animal-edit', label: 'Edit Animal' },
  { id: 'event-edit', label: 'Edit Event' },
  { id: 'ticket-type-edit', label: 'Edit Ticket Type' },
  { id: 'membership-type-edit', label: 'Edit Membership Type' },
  { id: 'gift-shop-edit', label: 'Edit Gift Shop' },
  { id: 'food-stand-edit', label: 'Edit Food Stand' },
  { id: 'worker-edit', label: 'Edit Worker' },
]

const ADMIN_REMOVE_ACTIONS = [
  { id: 'species-remove', label: 'Deactivate Species' },
  { id: 'enclosure-remove', label: 'Deactivate Enclosure' },
  { id: 'animal-remove', label: 'Deactivate Animal' },
  { id: 'event-remove', label: 'Deactivate Event' },
  { id: 'ticket-type-remove', label: 'Deactivate Ticket Type' },
  { id: 'membership-type-remove', label: 'Deactivate Membership Type' },
  { id: 'gift-shop-remove', label: 'Deactivate Gift Shop' },
  { id: 'food-stand-remove', label: 'Deactivate Food Stand' },
  { id: 'worker-remove', label: 'Deactivate Worker' },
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
  const [editDropdownOpen, setEditDropdownOpen] = useState(false)
  const [removeDropdownOpen, setRemoveDropdownOpen] = useState(false)
  const [msg, setMsg] = useState(null)
  const [toast, setToast] = useState(null)
  const [editId, setEditId] = useState('')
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
      setEditDropdownOpen(false)
        setRemoveDropdownOpen(false)
      }
    }
    if (addDropdownOpen || removeDropdownOpen) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [addDropdownOpen, editDropdownOpen, removeDropdownOpen])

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
    if (openModal === 'animal-edit') {
      loadAnimals()
      loadEnclosures()
      return
    }
    if (openModal === 'event-edit') {
      loadEvents()
      loadEnclosures()
      return
    }
    if (openModal === 'enclosure-edit') return void loadEnclosures()
    if (openModal === 'species-edit') return void loadSpecies()
    if (openModal === 'ticket-type-edit') return void loadTicketTypes()
    if (openModal === 'membership-type-edit') return void loadMembershipTypes()
    if (openModal === 'gift-shop-edit') return void loadGiftShops()
    if (openModal === 'food-stand-edit') return void loadFoodStands()
    if (openModal === 'worker-edit') return void loadWorkers()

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

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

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
    setEditDropdownOpen(false)
    setRemoveDropdownOpen(false)
    setEditId('')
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
                setEditDropdownOpen(false)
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
                setEditDropdownOpen((o) => !o)
                setAddDropdownOpen(false)
                setRemoveDropdownOpen(false)
              }}
              className="inline-flex items-center gap-2 font-heading text-sm font-semibold tracking-wider px-4 py-3 rounded-sm border border-border bg-background text-foreground hover:bg-muted transition-colors"
              aria-expanded={editDropdownOpen}
              aria-haspopup="true"
            >
              Edit
              <ChevronDown size={16} className={`transition-transform ${editDropdownOpen ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {editDropdownOpen && (
              <div
                className="absolute top-full left-0 mt-1 min-w-[220px] py-1 rounded-sm border border-border bg-card shadow-lg z-10"
                role="menu"
              >
                {ADMIN_EDIT_ACTIONS.map(({ id, label }) => (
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
                setEditDropdownOpen(false)
              }}
              className="inline-flex items-center gap-2 font-heading text-sm font-semibold tracking-wider px-4 py-3 rounded-sm border border-border bg-destructive text-destructive-foreground hover:opacity-90 transition-opacity"
              aria-expanded={removeDropdownOpen}
              aria-haspopup="true"
            >
              <Trash2 size={18} aria-hidden />
              Deactivate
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
                Open the full reports dashboard with filters and customization.
              </p>
            </div>
          </div>

          <div className="mt-3">
            <Link
              to="/admin/reports"
              className="inline-flex items-center justify-center font-heading text-sm font-semibold tracking-wider px-4 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Open Admin Reports
            </Link>
          </div>
        </div>
      </div>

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
        isOpen={openModal === 'species-edit'}
        onClose={() => setOpenModal(null)}
        title="Edit Species"
        submitLabel="Save"
        successText="Updated successfully."
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          const id = form.species_id?.value
          if (!id) return { error: 'Select a species to edit.' }
          const res = await api(`/api/admin/species/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              common_name: form.common_name?.value?.trim(),
              scientific_name: form.scientific_name?.value?.trim(),
              conservation_status: form.conservation_status?.value?.trim() || null,
              diet_type: form.diet_type?.value?.trim() || null,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to update species' }
          return null
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="species_id" className="text-sm font-medium text-foreground">Species *</label>
          <select
            id="species_id"
            name="species_id"
            className="border border-border rounded px-3 py-2 text-foreground bg-background"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {species.map((s) => (
              <option key={s.species_id} value={s.species_id}>{s.common_name} (ID {s.species_id})</option>
            ))}
          </select>
        </div>
        {editId && (() => {
          const sp = species.find((s) => String(s.species_id) === String(editId))
          if (!sp) return null
          return (
            <div key={editId} className="flex flex-col gap-3">
              <Input label="Common name" name="common_name" required defaultValue={sp.common_name || ''} />
              <Input label="Scientific name" name="scientific_name" required defaultValue={sp.scientific_name || ''} />
              <Input label="Conservation status" name="conservation_status" defaultValue={sp.conservation_status || ''} />
              <Input label="Diet type" name="diet_type" defaultValue={sp.diet_type || ''} />
            </div>
          )
        })()}
      </AddModal>

      <AddModal
        isOpen={openModal === 'enclosure-edit'}
        onClose={() => setOpenModal(null)}
        title="Edit Enclosure"
        submitLabel="Save"
        successText="Updated successfully."
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          const id = form.enclosure_id?.value
          if (!id) return { error: 'Select an enclosure to edit.' }
          const res = await api(`/api/admin/enclosures/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: form.name?.value?.trim(),
              enclosure_type: form.enclosure_type?.value?.trim() || null,
              capacity: form.capacity?.value ? Number(form.capacity.value) : null,
              current_occupancy: form.current_occupancy?.value ? Number(form.current_occupancy.value) : null,
              location_zone: form.location_zone?.value?.trim() || null,
              maintenance_cost: form.maintenance_cost?.value ? Number(form.maintenance_cost.value) : null,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to update enclosure' }
          return null
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="enclosure_id" className="text-sm font-medium text-foreground">Enclosure *</label>
          <select
            id="enclosure_id"
            name="enclosure_id"
            className="border border-border rounded px-3 py-2 text-foreground bg-background"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {enclosures.map((en) => (
              <option key={en.enclosure_id} value={en.enclosure_id}>{en.name} (ID {en.enclosure_id})</option>
            ))}
          </select>
        </div>
        {editId && (() => {
          const en = enclosures.find((x) => String(x.enclosure_id) === String(editId))
          if (!en) return null
          return (
            <div key={editId} className="flex flex-col gap-3">
              <Input label="Name" name="name" required defaultValue={en.name || ''} />
              <Input label="Enclosure type" name="enclosure_type" required defaultValue={en.enclosure_type || ''} />
              <Input label="Capacity" name="capacity" type="number" required defaultValue={en.capacity ?? ''} />
              <Input label="Current occupancy" name="current_occupancy" type="number" defaultValue={en.current_occupancy ?? ''} />
              <Input label="Location zone" name="location_zone" required defaultValue={en.location_zone || ''} />
              <Input label="Maintenance cost" name="maintenance_cost" type="number" step="0.01" required defaultValue={en.maintenance_cost ?? ''} />
            </div>
          )
        })()}
      </AddModal>

      <AddModal
        isOpen={openModal === 'animal-edit'}
        onClose={() => setOpenModal(null)}
        title="Edit Animal"
        submitLabel="Save"
        successText="Updated successfully."
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          const id = form.animal_id?.value
          if (!id) return { error: 'Select an animal to edit.' }
          const res = await api(`/api/admin/animals/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              enclosure_id: form.enclosure_id?.value,
              name: form.name?.value?.trim(),
              common_name: form.common_name?.value?.trim() || null,
              scientific_name: form.scientific_name?.value?.trim() || null,
              birth_date: form.birth_date?.value || null,
              sex: form.sex?.value?.trim() || null,
              health_status: form.health_status?.value?.trim() || null,
              weight: form.weight?.value ? Number(form.weight.value) : null,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to update animal' }
          return null
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="animal_id" className="text-sm font-medium text-foreground">Animal *</label>
          <select
            id="animal_id"
            name="animal_id"
            className="border border-border rounded px-3 py-2 text-foreground bg-background"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {animals.map((a) => (
              <option key={a.animal_id} value={a.animal_id}>
                {a.name} (ID {a.animal_id}) — {a.common_name || 'Unknown species'}
              </option>
            ))}
          </select>
        </div>
        {editId && (() => {
          const a = animals.find((x) => String(x.animal_id) === String(editId))
          if (!a) return null
          return (
            <div key={editId} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="enclosure_id_edit" className="text-sm font-medium text-foreground">Enclosure *</label>
                <select
                  id="enclosure_id_edit"
                  name="enclosure_id"
                  defaultValue={String(a.enclosure_id ?? '')}
                  className="border border-border rounded px-3 py-2 text-foreground bg-background"
                  required
                >
                  <option value="">Select…</option>
                  {enclosures.map((en) => (
                    <option key={en.enclosure_id} value={en.enclosure_id}>{en.name} (ID {en.enclosure_id})</option>
                  ))}
                </select>
              </div>
              <Input label="Name" name="name" required defaultValue={a.name || ''} />
              <Input label="Common name" name="common_name" defaultValue={a.common_name || ''} />
              <Input label="Scientific name" name="scientific_name" defaultValue={a.scientific_name || ''} />
              <Input label="Birth date" name="birth_date" type="date" defaultValue={dateOnly(a.birth_date)} />
              <Input label="Sex" name="sex" defaultValue={a.sex || ''} placeholder="e.g. M, F" />
              <Input label="Health status" name="health_status" defaultValue={a.health_status || ''} />
              <Input label="Weight" name="weight" type="number" step="0.01" defaultValue={a.weight ?? ''} />
            </div>
          )
        })()}
      </AddModal>

      <AddModal
        isOpen={openModal === 'event-edit'}
        onClose={() => setOpenModal(null)}
        title="Edit Event"
        submitLabel="Save"
        successText="Updated successfully."
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          const id = form.event_id?.value
          if (!id) return { error: 'Select an event to edit.' }
          const res = await api(`/api/admin/events/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              enclosure_id: form.enclosure_id?.value,
              name: form.name?.value?.trim(),
              description: form.description?.value?.trim() || null,
              event_datetime: form.event_datetime?.value || null,
              duration_minutes: form.duration_minutes?.value ? Number(form.duration_minutes.value) : null,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to update event' }
          return null
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="event_id" className="text-sm font-medium text-foreground">Event *</label>
          <select
            id="event_id"
            name="event_id"
            className="border border-border rounded px-3 py-2 text-foreground bg-background"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {events.map((ev) => (
              <option key={ev.event_id} value={ev.event_id}>
                {ev.name} (ID {ev.event_id}) — {ev.enclosure_name || 'Unknown enclosure'}
              </option>
            ))}
          </select>
        </div>
        {editId && (() => {
          const ev = events.find((x) => String(x.event_id) === String(editId))
          if (!ev) return null
          return (
            <div key={editId} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="event_enclosure_id" className="text-sm font-medium text-foreground">Enclosure *</label>
                <select
                  id="event_enclosure_id"
                  name="enclosure_id"
                  defaultValue={String(ev.enclosure_id ?? '')}
                  className="border border-border rounded px-3 py-2 text-foreground bg-background"
                  required
                >
                  <option value="">Select…</option>
                  {enclosures.map((en) => (
                    <option key={en.enclosure_id} value={en.enclosure_id}>{en.name} (ID {en.enclosure_id})</option>
                  ))}
                </select>
              </div>
              <Input label="Name" name="name" required defaultValue={ev.name || ''} />
              <Input label="Description" name="description" defaultValue={ev.description || ''} />
              <Input label="Event date & time" name="event_datetime" type="datetime-local" required defaultValue={datetimeLocalValue(ev.event_datetime)} />
              <Input label="Duration (minutes)" name="duration_minutes" type="number" required defaultValue={ev.duration_minutes ?? ''} />
            </div>
          )
        })()}
      </AddModal>

      <AddModal
        isOpen={openModal === 'ticket-type-edit'}
        onClose={() => setOpenModal(null)}
        title="Edit Ticket Type"
        submitLabel="Save"
        successText="Updated successfully."
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          const id = form.ticket_type_id?.value
          if (!id) return { error: 'Select a ticket type to edit.' }
          const res = await api(`/api/admin/ticket-types/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: form.name?.value?.trim(),
              price: form.price?.value ? Number(form.price.value) : null,
              valid_days: form.valid_days?.value ? Number(form.valid_days.value) : null,
              description: form.description?.value?.trim() || null,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to update ticket type' }
          return null
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="ticket_type_id" className="text-sm font-medium text-foreground">Ticket type *</label>
          <select
            id="ticket_type_id"
            name="ticket_type_id"
            className="border border-border rounded px-3 py-2 text-foreground bg-background"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {ticketTypes.map((t) => (
              <option key={t.ticket_type_id} value={t.ticket_type_id}>{t.name} (ID {t.ticket_type_id})</option>
            ))}
          </select>
        </div>
        {editId && (() => {
          const t = ticketTypes.find((x) => String(x.ticket_type_id) === String(editId))
          if (!t) return null
          return (
            <div key={editId} className="flex flex-col gap-3">
              <Input label="Name" name="name" required defaultValue={t.name || ''} />
              <Input label="Price" name="price" type="number" step="0.01" required defaultValue={t.price ?? ''} />
              <Input label="Valid days" name="valid_days" type="number" required defaultValue={t.valid_days ?? ''} />
              <Input label="Description" name="description" defaultValue={t.description || ''} />
            </div>
          )
        })()}
      </AddModal>

      <AddModal
        isOpen={openModal === 'membership-type-edit'}
        onClose={() => setOpenModal(null)}
        title="Edit Membership Type"
        submitLabel="Save"
        successText="Updated successfully."
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          const id = form.membership_type_id?.value
          if (!id) return { error: 'Select a membership type to edit.' }
          const res = await api(`/api/admin/membership-types/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: form.name?.value?.trim(),
              price: form.price?.value ? Number(form.price.value) : null,
              duration_months: form.duration_months?.value ? Number(form.duration_months.value) : null,
              benefits: form.benefits?.value?.trim() || null,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to update membership type' }
          return null
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="membership_type_id" className="text-sm font-medium text-foreground">Membership type *</label>
          <select
            id="membership_type_id"
            name="membership_type_id"
            className="border border-border rounded px-3 py-2 text-foreground bg-background"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {membershipTypes.map((m) => (
              <option key={m.membership_type_id} value={m.membership_type_id}>{m.name} (ID {m.membership_type_id})</option>
            ))}
          </select>
        </div>
        {editId && (() => {
          const m = membershipTypes.find((x) => String(x.membership_type_id) === String(editId))
          if (!m) return null
          return (
            <div key={editId} className="flex flex-col gap-3">
              <Input label="Name" name="name" required defaultValue={m.name || ''} />
              <Input label="Price" name="price" type="number" step="0.01" required defaultValue={m.price ?? ''} />
              <Input label="Duration (months)" name="duration_months" type="number" required defaultValue={m.duration_months ?? ''} />
              <Input label="Benefits" name="benefits" defaultValue={m.benefits || ''} />
            </div>
          )
        })()}
      </AddModal>

      <AddModal
        isOpen={openModal === 'gift-shop-edit'}
        onClose={() => setOpenModal(null)}
        title="Edit Gift Shop"
        submitLabel="Save"
        successText="Updated successfully."
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          const id = form.gift_shop_id?.value
          if (!id) return { error: 'Select a gift shop to edit.' }
          const res = await api(`/api/admin/gift-shops/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: form.name?.value?.trim(),
              location: form.location?.value?.trim() || null,
              opening_time: form.opening_time?.value || null,
              closing_time: form.closing_time?.value || null,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to update gift shop' }
          return null
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="gift_shop_id" className="text-sm font-medium text-foreground">Gift shop *</label>
          <select
            id="gift_shop_id"
            name="gift_shop_id"
            className="border border-border rounded px-3 py-2 text-foreground bg-background"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {giftShops.map((g) => (
              <option key={g.gift_shop_id} value={g.gift_shop_id}>{g.name} (ID {g.gift_shop_id})</option>
            ))}
          </select>
        </div>
        {editId && (() => {
          const g = giftShops.find((x) => String(x.gift_shop_id) === String(editId))
          if (!g) return null
          return (
            <div key={editId} className="flex flex-col gap-3">
              <Input label="Name" name="name" required defaultValue={g.name || ''} />
              <Input label="Location" name="location" required defaultValue={g.location || ''} />
              <Input label="Opening time" name="opening_time" type="time" required defaultValue={timeHHMM(g.opening_time)} />
              <Input label="Closing time" name="closing_time" type="time" required defaultValue={timeHHMM(g.closing_time)} />
            </div>
          )
        })()}
      </AddModal>

      <AddModal
        isOpen={openModal === 'food-stand-edit'}
        onClose={() => setOpenModal(null)}
        title="Edit Food Stand"
        submitLabel="Save"
        successText="Updated successfully."
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          const id = form.food_stand_id?.value
          if (!id) return { error: 'Select a food stand to edit.' }
          const res = await api(`/api/admin/food-stands/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: form.name?.value?.trim(),
              location: form.location?.value?.trim() || null,
              opening_time: form.opening_time?.value || null,
              closing_time: form.closing_time?.value || null,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to update food stand' }
          return null
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="food_stand_id" className="text-sm font-medium text-foreground">Food stand *</label>
          <select
            id="food_stand_id"
            name="food_stand_id"
            className="border border-border rounded px-3 py-2 text-foreground bg-background"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {foodStands.map((f) => (
              <option key={f.food_stand_id} value={f.food_stand_id}>{f.name} (ID {f.food_stand_id})</option>
            ))}
          </select>
        </div>
        {editId && (() => {
          const f = foodStands.find((x) => String(x.food_stand_id) === String(editId))
          if (!f) return null
          return (
            <div key={editId} className="flex flex-col gap-3">
              <Input label="Name" name="name" required defaultValue={f.name || ''} />
              <Input label="Location" name="location" required defaultValue={f.location || ''} />
              <Input label="Opening time" name="opening_time" type="time" required defaultValue={timeHHMM(f.opening_time)} />
              <Input label="Closing time" name="closing_time" type="time" required defaultValue={timeHHMM(f.closing_time)} />
            </div>
          )
        })()}
      </AddModal>

      <AddModal
        isOpen={openModal === 'worker-edit'}
        onClose={() => setOpenModal(null)}
        title="Edit Worker"
        submitLabel="Save"
        successText="Updated successfully."
        onSuccess={reloadOptions}
        onSubmit={async (e) => {
          const form = e.target
          const id = form.worker_id?.value
          if (!id) return { error: 'Select a worker to edit.' }
          const res = await api(`/api/admin/workers/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              first_name: form.first_name?.value?.trim(),
              last_name: form.last_name?.value?.trim(),
              email: form.email?.value?.trim(),
              role: form.role?.value?.trim() || 'worker',
              hire_date: form.hire_date?.value || null,
              salary: form.salary?.value ? Number(form.salary.value) : null,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to update worker' }
          return null
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="worker_id_edit" className="text-sm font-medium text-foreground">Worker *</label>
          <select
            id="worker_id_edit"
            name="worker_id"
            className="border border-border rounded px-3 py-2 text-foreground bg-background"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {workers.map((w) => (
              <option key={w.worker_id} value={w.worker_id}>
                {w.first_name} {w.last_name} (ID {w.worker_id}) — {w.role}
              </option>
            ))}
          </select>
        </div>
        {editId && (() => {
          const w = workers.find((x) => String(x.worker_id) === String(editId))
          if (!w) return null
          return (
            <div key={editId} className="flex flex-col gap-3">
              <Input label="First name" name="first_name" required defaultValue={w.first_name || ''} />
              <Input label="Last name" name="last_name" required defaultValue={w.last_name || ''} />
              <Input label="Email (login)" name="email" type="email" required defaultValue={w.email || ''} />
              <div className="flex flex-col gap-1">
                <label htmlFor="worker_role_edit" className="text-sm font-medium text-foreground">Role</label>
                <select
                  id="worker_role_edit"
                  name="role"
                  defaultValue={w.role || 'worker'}
                  className="border border-border rounded px-3 py-2 text-foreground bg-background"
                >
                  <option value="worker">Worker</option>
                  <option value="vet">Veterinarian</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <Input label="Hire date" name="hire_date" type="date" required defaultValue={dateOnly(w.hire_date)} />
              <Input label="Salary" name="salary" type="number" step="0.01" required defaultValue={w.salary ?? ''} />
              {w.username && (
                <p className="text-xs text-muted-foreground">Username: {w.username}</p>
              )}
            </div>
          )
        })()}
      </AddModal>

      <AddModal
        isOpen={openModal === 'animal-remove'}
        onClose={() => setOpenModal(null)}
        title="Deactivate Animal"
        onSuccess={reloadOptions}
        onToast={setToast}
        submitLabel="Deactivate"
        confirmMessage="Are you sure you want to deactivate this animal?"
        successText="Deactivated successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const animalId = form.animal_id?.value
          if (!animalId) return { error: 'Select an animal to deactivate.' }
          const res = await api(`/api/admin/animals/${animalId}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to deactivate animal' }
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
            No animals found to deactivate.
          </p>
        )}
      </AddModal>

      <AddModal
        isOpen={openModal === 'species-remove'}
        onClose={() => setOpenModal(null)}
        title="Deactivate Species"
        onSuccess={reloadOptions}
        onToast={setToast}
        submitLabel="Deactivate"
        confirmMessage="Are you sure you want to deactivate this species?"
        successText="Deactivated successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.species_id?.value
          if (!id) return { error: 'Select a species to deactivate.' }
          const res = await api(`/api/admin/species/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to deactivate species' }
          return null
        }}
      >
        <Select label="Species" name="species_id" required options={species} valueKey="species_id" labelKey="common_name" />
        {species.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No species found to deactivate.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'enclosure-remove'}
        onClose={() => setOpenModal(null)}
        title="Deactivate Enclosure"
        onSuccess={reloadOptions}
        onToast={setToast}
        submitLabel="Deactivate"
        confirmMessage="Are you sure you want to deactivate this enclosure?"
        successText="Deactivated successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.enclosure_id?.value
          if (!id) return { error: 'Select an enclosure to deactivate.' }
          const res = await api(`/api/admin/enclosures/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to deactivate enclosure' }
          return null
        }}
      >
        <Select label="Enclosure" name="enclosure_id" required options={enclosures} valueKey="enclosure_id" labelKey="name" />
        <p className="text-xs text-muted-foreground">Note: enclosures with active animals/events/workers cannot be deactivated.</p>
      </AddModal>

      <AddModal
        isOpen={openModal === 'event-remove'}
        onClose={() => setOpenModal(null)}
        title="Deactivate Event"
        onSuccess={reloadOptions}
        onToast={setToast}
        submitLabel="Deactivate"
        confirmMessage="Are you sure you want to deactivate this event?"
        successText="Deactivated successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.event_id?.value
          if (!id) return { error: 'Select an event to deactivate.' }
          const res = await api(`/api/admin/events/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to deactivate event' }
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
        {events.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No events found to deactivate.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'ticket-type-remove'}
        onClose={() => setOpenModal(null)}
        title="Deactivate Ticket Type"
        onSuccess={reloadOptions}
        onToast={setToast}
        submitLabel="Deactivate"
        confirmMessage="Are you sure you want to deactivate this ticket type?"
        successText="Deactivated successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.ticket_type_id?.value
          if (!id) return { error: 'Select a ticket type to deactivate.' }
          const res = await api(`/api/admin/ticket-types/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to deactivate ticket type' }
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
        {ticketTypes.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No ticket types found to deactivate.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'membership-type-remove'}
        onClose={() => setOpenModal(null)}
        title="Deactivate Membership Type"
        onSuccess={reloadOptions}
        onToast={setToast}
        submitLabel="Deactivate"
        confirmMessage="Are you sure you want to deactivate this membership type?"
        successText="Deactivated successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.membership_type_id?.value
          if (!id) return { error: 'Select a membership type to deactivate.' }
          const res = await api(`/api/admin/membership-types/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to deactivate membership type' }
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
        {membershipTypes.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No membership types found to deactivate.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'gift-shop-remove'}
        onClose={() => setOpenModal(null)}
        title="Deactivate Gift Shop"
        onSuccess={reloadOptions}
        onToast={setToast}
        submitLabel="Deactivate"
        confirmMessage="Are you sure you want to deactivate this gift shop?"
        successText="Deactivated successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.gift_shop_id?.value
          if (!id) return { error: 'Select a gift shop to deactivate.' }
          const res = await api(`/api/admin/gift-shops/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to deactivate gift shop' }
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
        {giftShops.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No gift shops found to deactivate.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'food-stand-remove'}
        onClose={() => setOpenModal(null)}
        title="Deactivate Food Stand"
        onSuccess={reloadOptions}
        onToast={setToast}
        submitLabel="Deactivate"
        confirmMessage="Are you sure you want to deactivate this food stand?"
        successText="Deactivated successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.food_stand_id?.value
          if (!id) return { error: 'Select a food stand to deactivate.' }
          const res = await api(`/api/admin/food-stands/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to deactivate food stand' }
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
        {foodStands.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-400">No food stands found to deactivate.</p>}
      </AddModal>

      <AddModal
        isOpen={openModal === 'worker-remove'}
        onClose={() => setOpenModal(null)}
        title="Deactivate Worker"
        onSuccess={reloadOptions}
        onToast={setToast}
        submitLabel="Deactivate"
        confirmMessage="Are you sure you want to deactivate this worker?"
        successText="Deactivated successfully."
        submitClassName="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
        onSubmit={async (e) => {
          const form = e.target
          const id = form.worker_id?.value
          if (!id) return { error: 'Select a worker to deactivate.' }
          const res = await api(`/api/admin/workers/${id}`, { method: 'DELETE' })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) return { error: data.error || 'Failed to deactivate worker' }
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
        <p className="text-xs text-muted-foreground">Deactivated workers keep historical references and cannot sign in.</p>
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
      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 z-[120] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-lg border px-4 py-3 text-sm shadow-lg animate-fade-in ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-red-200 bg-red-50 text-red-950'
          }`}
          role="status"
          aria-live="polite"
        >
          <p>{toast.text}</p>
        </div>
      )}
    </section>
  )
}
