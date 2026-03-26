import { useState, useEffect, useRef, useCallback } from 'react'
import { X, Plus, ChevronDown } from 'lucide-react'

const api = (path, options = {}) =>
  fetch(path, { ...options, credentials: 'include' })

function AddModal({ isOpen, onClose, title, children, onSubmit, onSuccess }) {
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
        setMessage({ type: 'success', text: 'Saved successfully.' })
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
              className="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Saving…' : 'Add'}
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

const ADMIN_ACTIONS = [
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

export default function AdminSection({ showTitle = true }) {
  const [species, setSpecies] = useState([])
  const [enclosures, setEnclosures] = useState([])
  const [openModal, setOpenModal] = useState(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [msg, setMsg] = useState(null)
  const dropdownRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [dropdownOpen])

  const reloadOptions = useCallback(async () => {
    try {
      const [sRes, eRes] = await Promise.all([
        api('/api/admin/species'),
        api('/api/admin/enclosures'),
      ])
      let errText = null
      if (sRes.ok) {
        const data = await sRes.json()
        setSpecies(Array.isArray(data) ? data : [])
      } else {
        setSpecies([])
        const err = await sRes.json().catch(() => ({}))
        errText =
          typeof err.error === 'string'
            ? err.error
            : `Could not load species (HTTP ${sRes.status}). Add species only works if the species table exists.`
      }
      if (eRes.ok) {
        const data = await eRes.json()
        setEnclosures(Array.isArray(data) ? data : [])
      } else {
        setEnclosures([])
        if (!errText) {
          const err = await eRes.json().catch(() => ({}))
          errText =
            typeof err.error === 'string' ? err.error : `Could not load enclosures (HTTP ${eRes.status}).`
        }
      }
      if (errText) setMsg({ type: 'error', text: errText })
      else setMsg(null)
    } catch {
      setMsg({ type: 'error', text: 'Failed to load species or enclosures.' })
    }
  }, [])

  useEffect(() => {
    reloadOptions()
  }, [reloadOptions])

  useEffect(() => {
    if (openModal === 'animal') reloadOptions()
  }, [openModal, reloadOptions])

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
    setDropdownOpen(false)
  }

  return (
    <section className="w-full">
      <div className="flex flex-col gap-2 w-full" ref={dropdownRef}>
        {showTitle && (
          <h2 className="font-heading text-xl font-bold text-foreground">Admin – Add to database</h2>
        )}
        {msg && <p className={msg.type === 'error' ? 'text-red-600 text-sm' : 'text-green-600 text-sm'}>{msg.text}</p>}
        <div className="relative">
          <button
            type="button"
            onClick={() => setDropdownOpen((o) => !o)}
            className="inline-flex items-center gap-2 font-heading text-sm font-semibold tracking-wider px-4 py-3 rounded-sm border border-border bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
          >
            <Plus size={18} aria-hidden />
            Add new +
            <ChevronDown size={16} className={`transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} aria-hidden />
          </button>
          {dropdownOpen && (
            <div
              className="absolute top-full left-0 mt-1 min-w-[200px] py-1 rounded-sm border border-border bg-card shadow-lg z-10"
              role="menu"
            >
              {ADMIN_ACTIONS.map(({ id, label }) => (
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
