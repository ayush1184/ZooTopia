import { useState, useEffect } from 'react'

const api = (path, options = {}) =>
  fetch(path, { ...options, credentials: 'include' })

function AddForm({ title, children, onSubmit }) {
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState(null)
  async function handleSubmit(e) {
    e.preventDefault()
    setMessage(null)
    setSubmitting(true)
    try {
      const result = await onSubmit(e)
      setMessage(result?.error ? { type: 'error', text: result.error } : { type: 'success', text: 'Saved successfully.' })
      if (!result?.error) e.target.reset()
    } catch {
      setMessage({ type: 'error', text: 'Request failed.' })
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <section className="bg-card border border-border rounded-lg p-4">
      <h3 className="font-heading text-base font-semibold text-foreground mb-3">{title}</h3>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {children}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Add'}
          </button>
          {message && (
            <span className={message.type === 'error' ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}>{message.text}</span>
          )}
        </div>
      </form>
    </section>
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

export default function AdminSection() {
  const [species, setSpecies] = useState([])
  const [enclosures, setEnclosures] = useState([])
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [sRes, eRes] = await Promise.all([
          api('/api/admin/species'),
          api('/api/admin/enclosures'),
        ])
        if (cancelled) return
        if (sRes.ok) {
          const data = await sRes.json()
          setSpecies(Array.isArray(data) ? data : [])
        }
        if (eRes.ok) {
          const data = await eRes.json()
          setEnclosures(Array.isArray(data) ? data : [])
        }
      } catch {
        if (!cancelled) setMsg({ type: 'error', text: 'Failed to load options.' })
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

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

  return (
    <section className="mt-8">
      <h2 className="font-heading text-xl font-bold text-foreground mb-4">Admin – Add to database</h2>
      {msg && <p className={msg.type === 'error' ? 'text-red-600' : 'text-green-600'}>{msg.text}</p>}
      <div className="grid gap-6 sm:grid-cols-1">
        <AddForm
          title="Add Species"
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
        </AddForm>

        <AddForm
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
          <Input label="Enclosure type" name="enclosure_type" />
          <Input label="Capacity" name="capacity" type="number" />
          <Input label="Current occupancy" name="current_occupancy" type="number" />
          <Input label="Location zone" name="location_zone" />
          <Input label="Maintenance cost" name="maintenance_cost" type="number" step="0.01" />
        </AddForm>

        <AddForm
          title="Add Animal"
          onSubmit={async (e) => {
            const form = e.target
            return postForm('/api/admin/animals', {
              species_id: form.species_id?.value,
              enclosure_id: form.enclosure_id?.value,
              name: form.name?.value?.trim(),
              birth_date: form.birth_date?.value || null,
              sex: form.sex?.value?.trim() || null,
              health_status: form.health_status?.value?.trim() || null,
              weight: form.weight?.value ? Number(form.weight.value) : null,
            })
          }}
        >
          <Select label="Species" name="species_id" required options={species} valueKey="species_id" labelKey="common_name" />
          <Select label="Enclosure" name="enclosure_id" required options={enclosures} valueKey="enclosure_id" labelKey="name" />
          <Input label="Name" name="name" required />
          <Input label="Birth date" name="birth_date" type="date" />
          <Input label="Sex" name="sex" placeholder="e.g. M, F" />
          <Input label="Health status" name="health_status" />
          <Input label="Weight" name="weight" type="number" step="0.01" />
        </AddForm>

        <AddForm
          title="Add Event"
          onSubmit={async (e) => {
            const form = e.target
            return postForm('/api/admin/events', {
              enclosure_id: form.enclosure_id?.value,
              name: form.name?.value?.trim(),
              description: form.description?.value?.trim() || null,
              event_datetime: form.event_datetime?.value || null,
              duration_minutes: form.duration_minutes?.value ? Number(form.duration_minutes.value) : null,
              max_capacity: form.max_capacity?.value ? Number(form.max_capacity.value) : null,
              additional_cost: form.additional_cost?.value ? Number(form.additional_cost.value) : null,
            })
          }}
        >
          <Select label="Enclosure" name="enclosure_id" required options={enclosures} valueKey="enclosure_id" labelKey="name" />
          <Input label="Name" name="name" required />
          <Input label="Description" name="description" />
          <Input label="Event date & time" name="event_datetime" type="datetime-local" />
          <Input label="Duration (minutes)" name="duration_minutes" type="number" />
          <Input label="Max capacity" name="max_capacity" type="number" />
          <Input label="Additional cost" name="additional_cost" type="number" step="0.01" />
        </AddForm>

        <AddForm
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
        </AddForm>

        <AddForm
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
        </AddForm>

        <AddForm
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
          <Input label="Location" name="location" />
          <Input label="Opening time" name="opening_time" type="time" />
          <Input label="Closing time" name="closing_time" type="time" />
        </AddForm>

        <AddForm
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
          <Input label="Location" name="location" />
          <Input label="Opening time" name="opening_time" type="time" />
          <Input label="Closing time" name="closing_time" type="time" />
        </AddForm>

        <AddForm
          title="Add Product"
          onSubmit={async (e) => {
            const form = e.target
            return postForm('/api/admin/products', {
              name: form.name?.value?.trim(),
              price: form.price?.value ? Number(form.price.value) : null,
              category: form.category?.value?.trim() || null,
              description: form.description?.value?.trim() || null,
            })
          }}
        >
          <Input label="Name" name="name" required />
          <Input label="Price" name="price" type="number" step="0.01" />
          <Input label="Category" name="category" />
          <Input label="Description" name="description" />
        </AddForm>
      </div>
    </section>
  )
}
