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
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-row gap-8 items-start flex-wrap">
          {profile.role === 'admin' && (
            <div className="shrink-0">
              <AdminSection />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-heading text-2xl font-bold text-foreground mb-2">Account settings</h1>
            <p className="text-muted-foreground capitalize">Account type: {profile.type}</p>
          </div>
        </div>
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
