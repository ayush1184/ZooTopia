import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AdminSection from '../components/AdminSection'
import { apiUrl } from '../apiBase'

const USER_STORAGE_KEY = 'zootopia_user'
const AUTH_CHANGED_EVENT = 'zootopia-auth-changed'

// Extract YYYY-MM-DD from any date string without timezone shift
function toDateInputValue(dateStr) {
  if (!dateStr) return ''
  const match = String(dateStr).match(/(\d{4})-(\d{2})-(\d{2})/)
  if (match) return `${match[1]}-${match[2]}-${match[3]}`
  const d = new Date(dateStr)
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }
  return ''
}

function formatDateDisplay(dateStr) {
  if (!dateStr) return '—'
  // Prefer YYYY-MM-DD match to avoid timezone shift
  const match = String(dateStr).match(/(\d{4})-(\d{2})-(\d{2})/)
  if (match) {
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  }
  // Fallback for any other parseable date string
  const d = new Date(dateStr)
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  }
  return String(dateStr)
}

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground shrink-0 sm:w-40">{label}</dt>
      <dd className="text-foreground">{value ?? '—'}</dd>
    </div>
  )
}

const SECTION_ROUTES = {
  profile: '/settings-profile',
  tickets: '/settings-tickets',
  membership: '/settings-membership',
  transactions: '/settings-transactions',
  health: '/settings-health',
  notifications: '/settings-notifications',
}

function getDefaultSection(profile) {
  if (profile?.type === 'customer') return 'profile'
  if (profile?.type === 'worker') return 'profile'
  return 'profile'
}

export default function SettingsPage({ section = 'index' }) {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [unauthorized, setUnauthorized] = useState(false)
  const [membership, setMembership] = useState([])
  const [membershipLoading, setMembershipLoading] = useState(false)
  const [membershipError, setMembershipError] = useState(null)
  const [myTickets, setMyTickets] = useState([])
  const [myTicketsLoading, setMyTicketsLoading] = useState(false)
  const [myTicketsError, setMyTicketsError] = useState(null)
  const [workerTransactions, setWorkerTransactions] = useState([])
  const [workerTransactionsLoading, setWorkerTransactionsLoading] = useState(false)
  const [workerTransactionsError, setWorkerTransactionsError] = useState(null)

  // Zookeeper sick reporting
  const [workerAnimals, setWorkerAnimals] = useState([])
  const [reportForm, setReportForm] = useState({ animal_id: '', notes: '' })
  const [reportSaving, setReportSaving] = useState(false)
  const [reportError, setReportError] = useState(null)
  const [reportSuccess, setReportSuccess] = useState(false)

  // Zookeeper notifications
  const [notifications, setNotifications] = useState([])
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [notificationsError, setNotificationsError] = useState(null)

  // Edit mode state
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  // Delete state
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function fetchMe() {
      try {
        const res = await fetch(apiUrl('/api/me'), { credentials: 'include' })
        if (cancelled) return
        if (res.status === 401) {
          setUnauthorized(true)
          setProfile(null)
          return
        }
        if (!res.ok) {
          setProfile(null)
          return
        }
        const data = await res.json()
        setProfile(data)
        setUnauthorized(false)
      } catch {
        if (!cancelled) setProfile(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchMe()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!profile || profile.type !== 'customer') return

    let cancelled = false
    async function fetchMembership() {
      setMembershipLoading(true)
      setMembershipError(null)
      try {
        const res = await fetch(apiUrl('/api/membership'), { credentials: 'include' })
        if (cancelled) return

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setMembershipError(data.error || 'Failed to load membership')
          setMembership([])
          return
        }

        const data = await res.json()
        setMembership(Array.isArray(data) ? data : [])
      } catch {
        if (!cancelled) {
          setMembershipError('Unable to reach server.')
          setMembership([])
        }
      } finally {
        if (!cancelled) setMembershipLoading(false)
      }
    }

    fetchMembership()
    return () => {
      cancelled = true
    }
  }, [profile])

  useEffect(() => {
    if (!profile || profile.type !== 'customer') return

    let cancelled = false
    async function fetchMyTickets() {
      setMyTicketsLoading(true)
      setMyTicketsError(null)
      try {
        const res = await fetch(apiUrl('/api/my-tickets'), { credentials: 'include' })
        if (cancelled) return

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setMyTicketsError(data.error || 'Failed to load tickets')
          setMyTickets([])
          return
        }

        const data = await res.json()
        setMyTickets(Array.isArray(data) ? data : [])
      } catch {
        if (!cancelled) {
          setMyTicketsError('Unable to reach server.')
          setMyTickets([])
        }
      } finally {
        if (!cancelled) setMyTicketsLoading(false)
      }
    }

    fetchMyTickets()
    return () => {
      cancelled = true
    }
  }, [profile])

  useEffect(() => {
    if (!profile || profile.type !== 'worker') return

    let cancelled = false

    async function fetchWorkerTransactions() {
      setWorkerTransactionsLoading(true)
      setWorkerTransactionsError(null)
      try {
        const res = await fetch(apiUrl('/api/worker-transactions'), { credentials: 'include' })
        if (cancelled) return

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setWorkerTransactionsError(data.error || 'Failed to load transactions')
          setWorkerTransactions([])
          return
        }

        const data = await res.json()
        setWorkerTransactions(Array.isArray(data) ? data : [])
      } catch {
        if (!cancelled) {
          setWorkerTransactionsError('Unable to reach server.')
          setWorkerTransactions([])
        }
      } finally {
        if (!cancelled) setWorkerTransactionsLoading(false)
      }
    }

    fetchWorkerTransactions()
    return () => {
      cancelled = true
    }
  }, [profile])

  useEffect(() => {
    if (!profile || profile.type !== 'worker' || String(profile.role ?? '').toLowerCase() !== 'worker') return
    let cancelled = false
    fetch(apiUrl('/api/worker/animals'), { credentials: 'include' })
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (!cancelled) setWorkerAnimals(Array.isArray(data) ? data : []) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [profile])

  useEffect(() => {
    if (!profile || profile.type !== 'worker' || String(profile.role ?? '').toLowerCase() !== 'worker') return
    let cancelled = false
    setNotificationsLoading(true)
    fetch(apiUrl('/api/worker/notifications'), { credentials: 'include' })
      .then(r => r.json())
      .then(data => { if (!cancelled) setNotifications(Array.isArray(data) ? data : []) })
      .catch(() => { if (!cancelled) setNotificationsError('Unable to load notifications.') })
      .finally(() => { if (!cancelled) setNotificationsLoading(false) })
    return () => { cancelled = true }
  }, [profile])

  async function handleReportSick(e) {
    e.preventDefault()
    setReportSaving(true)
    setReportError(null)
    setReportSuccess(false)
    try {
      const res = await fetch(apiUrl('/api/worker/report-sick'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ animal_id: Number(reportForm.animal_id), notes: reportForm.notes || null }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setReportError(data.error || 'Failed to submit report'); return }
      setReportSuccess(true)
      setReportForm({ animal_id: '', notes: '' })
      setTimeout(() => setReportSuccess(false), 4000)
    } catch {
      setReportError('Unable to reach server.')
    } finally {
      setReportSaving(false)
    }
  }

  async function handleMarkRead(notificationId) {
    try {
      await fetch(apiUrl(`/api/worker/notifications/${notificationId}/read`), {
        method: 'PUT',
        credentials: 'include',
      })
      setNotifications(ns => ns.map(n => n.notification_id === notificationId ? { ...n, is_read: 1 } : n))
    } catch { /* ignore */ }
  }

  function startEditing() {
    setEditForm(
      profile.type === 'customer'
        ? {
            first_name: profile.first_name ?? '',
            last_name: profile.last_name ?? '',
            email: profile.email ?? '',
            phone: profile.phone ?? '',
            date_of_birth: toDateInputValue(profile.date_of_birth),
          }
        : {}
    )
    setSaveError(null)
    setEditing(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    try {
      const res = await fetch(apiUrl('/api/me'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(editForm),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setSaveError(data.error || 'Save failed. Please try again.')
        return
      }
      // Re-fetch profile to reflect updated values
      const meRes = await fetch(apiUrl('/api/me'), { credentials: 'include' })
      if (meRes.ok) {
        const meData = await meRes.json()
        setProfile(meData)
      }
      setEditing(false)
    } catch {
      setSaveError('Unable to reach server. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setDeleteError(null)
    try {
      const res = await fetch(apiUrl('/api/me'), {
        method: 'DELETE',
        credentials: 'include',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setDeleteError(data.error || 'Deletion failed. Please try again.')
        return
      }
      localStorage.removeItem(USER_STORAGE_KEY)
      window.dispatchEvent(new Event(AUTH_CHANGED_EVENT))
      navigate('/signin')
    } catch {
      setDeleteError('Unable to reach server. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  const isCustomer = profile?.type === 'customer'
  const isWorker = profile?.type === 'worker'
  const isRegularWorker = isWorker && String(profile.role ?? '').toLowerCase() === 'worker'
  const defaultSection = getDefaultSection(profile)
  const allowedSections = new Set(['profile'])
  if (isCustomer) {
    allowedSections.add('tickets')
    allowedSections.add('membership')
  }
  if (isWorker) {
    allowedSections.add('transactions')
  }
  if (isRegularWorker) {
    allowedSections.add('health')
    allowedSections.add('notifications')
  }

  const effectiveSection = section === 'index' ? defaultSection : section
  const sectionAllowed = allowedSections.has(effectiveSection)

  useEffect(() => {
    if (loading || unauthorized || !profile) return
    if (section === 'index') {
      navigate(SECTION_ROUTES[defaultSection], { replace: true })
      return
    }
    if (!sectionAllowed) {
      navigate(SECTION_ROUTES[defaultSection], { replace: true })
    }
  }, [defaultSection, loading, navigate, profile, section, sectionAllowed, unauthorized])

  if (section === 'index' || !sectionAllowed) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading section…</span>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
        <span className="sr-only">Loading settings…</span>
      </div>
    )
  }

  if (unauthorized || !profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">Sign in to view settings</h2>
          <p className="text-muted-foreground mb-4">Your account details are available after you sign in.</p>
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

  const sectionTitles = {
    profile: 'Profile',
    tickets: 'Your Tickets',
    membership: 'Membership',
    transactions: 'Your Transactions',
    health: 'Report sick animal',
    notifications: 'Animal health notifications',
  }

  return (
    <>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-heading text-2xl font-bold text-foreground mb-2">{sectionTitles[effectiveSection]}</h1>
        {/* <p className="text-muted-foreground capitalize">
          Account type: {profile.type} · Section: {sectionTitles[effectiveSection]}
        </p>*/}
        {String(profile.role ?? '').toLowerCase() === 'vet' && (
          <div className="mt-4">
            <Link
              to="/vet-dashboard"
              className="inline-flex items-center gap-2 font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Open Vet Dashboard
            </Link>
          </div>
        )}
        {String(profile.role ?? '').toLowerCase() === 'admin' && (
          <div className="mt-4">
            <AdminSection showTitle={false} />
          </div>
        )}
      </div>

      <div className="max-w-2xl mx-auto px-4 pb-8">
        {effectiveSection === 'profile' && (
        <section className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg font-semibold text-foreground">Profile</h2>
            {!editing && (
              <button
                type="button"
                onClick={startEditing}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Edit
              </button>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="flex flex-col gap-4">
              {saveError && (
                <p className="px-3 py-2 rounded-sm bg-red-50 text-red-700 text-sm" role="alert">
                  {saveError}
                </p>
              )}

              {isCustomer ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">First name</label>
                      <input
                        type="text"
                        value={editForm.first_name}
                        onChange={(e) => setEditForm((f) => ({ ...f, first_name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">Last name</label>
                      <input
                        type="text"
                        value={editForm.last_name}
                        onChange={(e) => setEditForm((f) => ({ ...f, last_name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Email</label>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                      className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Phone</label>
                    <input
                      type="tel"
                      value={editForm.phone}
                      onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                      className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Date of birth</label>
                    <input
                      type="date"
                      value={editForm.date_of_birth}
                      onChange={(e) => setEditForm((f) => ({ ...f, date_of_birth: e.target.value }))}
                      className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                      required
                    />
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No editable fields for this account type.</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-60 disabled:pointer-events-none"
                >
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                  className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm border border-border text-foreground hover:bg-muted transition-colors disabled:opacity-60 disabled:pointer-events-none"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <dl className="flex flex-col gap-4">
              <Field label="Username" value={profile.username} />
              <Field label="Role" value={profile.role} />
              <Field label="First name" value={profile.first_name} />
              <Field label="Last name" value={profile.last_name} />

              {isCustomer ? (
                <>
                  <Field label="Email" value={profile.email} />
                  <Field label="Phone" value={profile.phone} />
                  <Field label="Registration date" value={formatDateDisplay(profile.registration_date)} />
                  <Field label="Date of birth" value={formatDateDisplay(profile.date_of_birth)} />
                </>
              ) : (
                <>
                  <Field label="Job role" value={profile.job_role} />
                  <Field label="Hire date" value={profile.hire_date} />
                  <Field label="Salary" value={profile.salary != null ? String(profile.salary) : null} />
                </>
              )}
            </dl>
          )}

          {isCustomer && (
            <section className="border-t border-border mt-6 pt-6">
              <h3 className="font-heading text-lg font-semibold text-foreground mb-2">Danger zone</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Permanently deactivate your account. This cannot be undone.
              </p>

              {deleteError && (
                <p className="mb-4 px-3 py-2 rounded-sm bg-red-50 text-red-700 text-sm" role="alert">
                  {deleteError}
                </p>
              )}

              {deleteConfirm ? (
                <div className="flex flex-col gap-3">
                  <p className="text-sm font-medium text-foreground">
                    Are you sure? Your account will be deactivated and you will be signed out.
                  </p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={deleting}
                      className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-60 disabled:pointer-events-none"
                    >
                      {deleting ? 'Deleting…' : 'Yes, delete my account'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setDeleteConfirm(false); setDeleteError(null) }}
                      disabled={deleting}
                      className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm border border-border text-foreground hover:bg-muted transition-colors disabled:opacity-60 disabled:pointer-events-none"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(true)}
                  className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm border border-red-300 text-red-600 hover:bg-red-50 transition-colors"
                >
                  Delete account
                </button>
              )}
            </section>
          )}
        </section>
        )}

        {isCustomer && effectiveSection === 'tickets' && (
          <section className="bg-card border border-border rounded-lg p-6 mt-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-heading text-lg font-semibold text-foreground mb-2">Your tickets</h2>
                <p className="text-muted-foreground">Admission tickets linked to your account.</p>
              </div>
            </div>

            <div className="mt-4">
              {myTicketsLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
                  Loading tickets…
                </div>
              ) : myTicketsError ? (
                <p className="text-sm text-muted-foreground">{myTicketsError}</p>
              ) : myTickets.length === 0 ? (
                <p className="text-sm text-muted-foreground">No tickets yet. Purchase on the tickets page.</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {myTickets.map((t) => (
                    <div key={t.ticket_id} className="p-4 rounded-sm border border-border bg-background">
                      <p className="font-heading font-semibold text-foreground">{t.age}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Price:{' '}
                        {t.price != null ? `$${Number(t.price).toFixed(2)}` : '—'}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Valid:{' '}
                        {t.valid_days != null
                          ? `${t.valid_days} day${Number(t.valid_days) === 1 ? '' : 's'}`
                          : '—'}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Visit date: {formatDateDisplay(t.visit_date)}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Purchased: {formatDateDisplay(t.date_bought)}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Valid through: {formatDateDisplay(t.date_expired)}
                      </p>
                      {t.description?.trim() ? (
                        <p className="text-sm text-foreground/90 mt-2 whitespace-pre-wrap">{t.description}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {isCustomer && effectiveSection === 'membership' && (
          <section className="bg-card border border-border rounded-lg p-6 mt-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-heading text-lg font-semibold text-foreground mb-2">Membership</h2>
                <p className="text-muted-foreground">Your current membership tier and benefits.</p>
              </div>
            </div>

            <div className="mt-4">
              {membershipLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
                  Loading membership…
                </div>
              ) : membershipError ? (
                <p className="text-sm text-muted-foreground">{membershipError}</p>
              ) : membership.length === 0 ? (
                <p className="text-sm text-muted-foreground">No membership found.</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {membership.slice(0, 2).map((m) => (
                    <div key={m.membership_id} className="p-4 rounded-sm border border-border bg-background">
                      <p className="font-heading font-semibold text-foreground">
                        {m.membership_tier}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Start date: {formatDateDisplay(m.start_date)}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Price:{' '}
                        {m.price != null ? `$${Number(m.price).toFixed(2)}` : '—'}
                      </p>
                      {m.benefits && (
                        <p className="text-sm text-foreground/90 mt-2 whitespace-pre-wrap">
                          {m.benefits}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {!isCustomer && profile.type === 'worker' && effectiveSection === 'transactions' && (
          <section className="bg-card border border-border rounded-lg p-6 mt-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-heading text-lg font-semibold text-foreground mb-2">
                  Your transactions
                </h2>
                <p className="text-muted-foreground">
                  View purchases and checkout history you processed.
                </p>
              </div>

              <div className="shrink-0">
                {workerTransactionsLoading ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
                    Loading…
                  </div>
                ) : workerTransactionsError ? (
                  <p className="text-sm text-muted-foreground">{workerTransactionsError}</p>
                ) : workerTransactions.length > 0 ? (
                  <Link
                    to="/worker-transactions"
                    className="inline-flex items-center gap-2 text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    View your transactions
                  </Link>
                ) : null}
              </div>
            </div>
          </section>
        )}

        {!isCustomer && profile.type === 'worker' && String(profile.role ?? '').toLowerCase() === 'worker' && effectiveSection === 'health' && (
          <>
            <section className="bg-card border border-border rounded-lg p-6 mt-6">
              <h2 className="font-heading text-lg font-semibold text-foreground mb-1">Report sick animal</h2>
              <p className="text-muted-foreground text-sm mb-4">
                If you notice an animal showing signs of illness, report it here. A veterinarian will be notified to assess and treat the animal.
              </p>
              <form onSubmit={handleReportSick} className="flex flex-col gap-3">
                {reportError && (
                  <p className="px-3 py-2 rounded-sm bg-red-50 text-red-700 text-sm" role="alert">{reportError}</p>
                )}
                {reportSuccess && (
                  <p className="px-3 py-2 rounded-sm bg-green-50 text-green-700 text-sm" role="status">
                    Report submitted. The vet team has been notified.
                  </p>
                )}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Animal *</label>
                  <select
                    value={reportForm.animal_id}
                    onChange={e => setReportForm(f => ({ ...f, animal_id: e.target.value }))}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm"
                    required
                  >
                    <option value="">Select an animal…</option>
                    {workerAnimals.map(a => (
                      <option key={a.animal_id} value={a.animal_id}>
                        {a.name} ({a.species_name}) — {a.enclosure_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Observations / notes</label>
                  <textarea
                    value={reportForm.notes}
                    onChange={e => setReportForm(f => ({ ...f, notes: e.target.value }))}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm resize-none"
                    rows={3}
                    placeholder="Describe what you observed (e.g. lethargy, loss of appetite, unusual behaviour)…"
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    disabled={reportSaving || !reportForm.animal_id}
                    className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-60 disabled:pointer-events-none"
                  >
                    {reportSaving ? 'Submitting…' : 'Submit report'}
                  </button>
                </div>
              </form>
            </section>

          </>
        )}

        {!isCustomer && profile.type === 'worker' && String(profile.role ?? '').toLowerCase() === 'worker' && effectiveSection === 'notifications' && (
          <section className="bg-card border border-border rounded-lg p-6 mt-6">
            <h2 className="font-heading text-lg font-semibold text-foreground mb-1">Animal health notifications</h2>
            <p className="text-muted-foreground text-sm mb-4">
              You will be notified here when an animal you reported has been treated and marked healthy.
            </p>
            {notificationsLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden />
                Loading…
              </div>
            ) : notificationsError ? (
              <p className="text-sm text-red-600">{notificationsError}</p>
            ) : notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notifications yet.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {notifications.map(n => (
                  <div
                    key={n.notification_id}
                    className={`p-4 rounded-sm border ${n.is_read ? 'border-border bg-background' : 'border-primary/30 bg-primary/5'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {!n.is_read && (
                          <span className="inline-block mb-1 text-xs font-semibold text-primary px-2 py-0.5 rounded-full bg-primary/10">New</span>
                        )}
                        <p className="text-sm text-foreground">{n.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {n.created_at ? new Date(n.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                        </p>
                      </div>
                      {!n.is_read && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n.notification_id)}
                          className="shrink-0 text-xs font-semibold text-primary hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <div className="mt-6">
          <Link
            to="/"
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to home
          </Link>
        </div>
      </div>
    </>
  )
}
