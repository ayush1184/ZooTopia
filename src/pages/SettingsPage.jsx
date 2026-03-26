import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import AdminSection from '../components/AdminSection'

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground shrink-0 sm:w-40">{label}</dt>
      <dd className="text-foreground">{value ?? '—'}</dd>
    </div>
  )
}

export default function SettingsPage() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [unauthorized, setUnauthorized] = useState(false)
  const [membership, setMembership] = useState([])
  const [membershipLoading, setMembershipLoading] = useState(false)
  const [membershipError, setMembershipError] = useState(null)
  const [workerTransactions, setWorkerTransactions] = useState([])
  const [workerTransactionsLoading, setWorkerTransactionsLoading] = useState(false)
  const [workerTransactionsError, setWorkerTransactionsError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function fetchMe() {
      try {
        const res = await fetch('/api/me', { credentials: 'include' })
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
        const res = await fetch('/api/membership', { credentials: 'include' })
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
    if (!profile || profile.type !== 'worker') return

    let cancelled = false

    async function fetchWorkerTransactions() {
      setWorkerTransactionsLoading(true)
      setWorkerTransactionsError(null)
      try {
        const res = await fetch('/api/worker-transactions', { credentials: 'include' })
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

  const isCustomer = profile.type === 'customer'

  return (
    <>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-heading text-2xl font-bold text-foreground mb-2">Account settings</h1>
        <p className="text-muted-foreground capitalize">Account type: {profile.type}</p>
        {String(profile.role ?? '').toLowerCase() === 'admin' && (
          <div className="mt-4">
            <AdminSection showTitle={false} />
          </div>
        )}
      </div>

      <div className="max-w-2xl mx-auto px-4 pb-8">
        <section className="bg-card border border-border rounded-lg p-6">
          <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Profile</h2>
          <dl className="flex flex-col gap-4">
            <Field label="Username" value={profile.username} />
            <Field label="Role" value={profile.role} />
            <Field label="First name" value={profile.first_name} />
            <Field label="Last name" value={profile.last_name} />

            {isCustomer ? (
              <>
                <Field label="Email" value={profile.email} />
                <Field label="Phone" value={profile.phone} />
                <Field label="Registration date" value={profile.registration_date} />
                <Field label="Date of birth" value={profile.date_of_birth} />
              </>
            ) : (
              <>
                <Field label="Job role" value={profile.job_role} />
                <Field label="Hire date" value={profile.hire_date} />
                <Field label="Salary" value={profile.salary != null ? String(profile.salary) : null} />
                <Field label="Phone" value={profile.phone} />
              </>
            )}
          </dl>
        </section>

        {isCustomer && (
          <section className="bg-card border border-border rounded-lg p-6 mt-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-heading text-lg font-semibold text-foreground mb-2">Membership</h2>
                <p className="text-muted-foreground">Your current membership tier and benefits.</p>
              </div>
              <div className="shrink-0">
                <Link
                  to="/transactions"
                  className="inline-flex items-center gap-2 text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  View transactions
                </Link>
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
                        Start date: {m.start_date ? String(m.start_date) : '—'}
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

        {!isCustomer && profile.type === 'worker' && (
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
