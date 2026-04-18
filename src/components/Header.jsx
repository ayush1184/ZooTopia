import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { Menu, X, LogOut, Stethoscope, BarChart3, User, Ticket, CreditCard, Receipt, HeartPulse, Bell } from 'lucide-react'
import { apiUrl } from '../apiBase'
import { AUTH_CHANGED_EVENT, USER_STORAGE_KEY } from '../ticketCart'

function getInitials(username) {
  if (!username || !username.length) return '?'
  const parts = username.trim().split(/[\s_.-]+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase().slice(0, 2)
  }
  return username.slice(0, 2).toUpperCase()
}


const navLinks = [
  {
    label: 'Visit',
    href: '/visit',
    children: [
      { label: 'Maps', href: '/maps' }
    ],
  },
  { label: 'Tickets', href: '/tickets' },
  { label: 'Membership', href: '/membership' },
  {
    label: 'Animals',
    href: '/animals',
  },
  {
    label: 'Enclosures',
    href: '/enclosures',
  },
  {
    label: 'Food Stands',
    href: '/foodstands',
  },
  {
    label: 'Gift Shops',
    href: '/giftshops',
  },
  {
    label: 'Events',
    href: '/events',
  },
  {
    label: 'Support',
    href: '/support',
    children: [
      { label: 'Hours & Information', href: '/visit' },
      { label: 'Contact Us', href: '/contact' },
    ],
  },
]

/** Main nav items hidden for staff accounts (worker sign-in: worker / vet / admin). */
const STAFF_HIDDEN_VISITOR_NAV_HREFS = new Set(['/tickets', '/membership', '/enclosures', '/foodstands', '/giftshops'])

function getNavLinksForUser(user) {
  if (user?.worker_id == null) return navLinks
  return navLinks.filter((item) => item.href && !STAFF_HIDDEN_VISITOR_NAV_HREFS.has(item.href))
}

function getSettingsMenuItems(user) {
  if (!user) return []
  const role = String(user.role ?? '').toLowerCase()
  const isCustomer = user.customer_id != null || role === 'customer'
  const isWorker = user.worker_id != null || ['worker', 'vet', 'admin'].includes(role)

  const items = [{ label: 'Profile', href: '/settings-profile', icon: User }]
  if (isCustomer) {
    items.push({ label: 'Your Tickets', href: '/settings-tickets', icon: Ticket })
    items.push({ label: 'Membership', href: '/settings-membership', icon: CreditCard })
    items.push({ label: 'Your Transactions', href: '/transactions', icon: Receipt })
  }
  if (isWorker && role === 'worker') {
    items.push({ label: 'Report Sick Animal', href: '/settings-health', icon: HeartPulse })
    items.push({ label: 'Health Notifications', href: '/settings-notifications', icon: Bell })
  }
  return items
}

function SignInModal({ isOpen, onClose, onOpenSignUp, onSignInSuccess }) {
  const [userType, setUserType] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    const handleEscape = (e) => e.key === 'Escape' && onClose()
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
      setUserType(null)
      setError(null)
      setNotice(null)
    }
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  async function handleSubmit(e) {
    e.preventDefault()
    const form = e.target
    const username = form.signin_username.value.trim()
    const password = form.signin_password.value
    setError(null)
    setNotice(null)
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/api/signin'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, userType }),
        credentials: 'include',
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        form.reset()
        onSignInSuccess?.(data)
        onClose()
        return
      }
      if (res.status === 404 && data.error === 'not_found') {
        if (data.userType === 'customer') {
          setNotice('signup')
        } else {
          setNotice('worker_admin')
        }
        return
      }
      setError(data.error || 'Sign in failed. Please try again.')
    } catch {
      setError('Unable to reach server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleOpenSignUp() {
    onClose()
    onOpenSignUp?.()
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      aria-modal="true"
      role="dialog"
      aria-labelledby="signin-title"
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md rounded-lg bg-card shadow-xl border border-border p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 id="signin-title" className="font-heading text-xl font-bold text-foreground">
            Sign in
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

        {userType == null ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-foreground">Are you a customer or a worker?</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setUserType('customer')}
                className="font-heading text-sm font-semibold tracking-wider px-5 py-3 rounded-sm border-2 border-primary bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => setUserType('worker')}
                className="font-heading text-sm font-semibold tracking-wider px-5 py-3 rounded-sm border-2 border-border bg-background text-foreground hover:bg-muted transition-colors"
              >
                Worker
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-sm text-muted-foreground">Signing in as</span>
              <span className="font-medium text-foreground capitalize">{userType}</span>
              <button
                type="button"
                onClick={() => { setUserType(null); setError(null); setNotice(null) }}
                className="text-xs text-primary hover:underline"
              >
                Change
              </button>
            </div>
            {error && (
              <p className="mb-4 px-3 py-2 rounded-sm bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400 text-sm" role="alert">
                {error}
              </p>
            )}
            {notice === 'signup' && (
              <div className="mb-4 px-3 py-2 rounded-sm bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-sm" role="alert">
                <p className="mb-2">No account found with that username. Please sign up to create a customer account.</p>
                <button
                  type="button"
                  onClick={handleOpenSignUp}
                  className="font-heading text-sm font-semibold tracking-wider text-primary hover:underline"
                >
                  Sign up
                </button>
              </div>
            )}
            {notice === 'worker_admin' && (
              <p className="mb-4 px-3 py-2 rounded-sm bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-sm" role="alert">
                Your login credentials were not found. Please ask an Administrator to create your account.
              </p>
            )}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label htmlFor="signin-username" className="block text-sm font-medium text-foreground mb-1.5">
                  Username
                </label>
                <input
                  id="signin-username"
                  name="signin_username"
                  type="text"
                  autoComplete="username"
                  className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                  placeholder="your_username"
                  required
                />
              </div>
              <div>
                <label htmlFor="signin-password" className="block text-sm font-medium text-foreground mb-1.5">
                  Password
                </label>
                <input
                  id="signin-password"
                  name="signin_password"
                  type="password"
                  autoComplete="current-password"
                  className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                  placeholder="••••••••"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-60 disabled:pointer-events-none"
              >
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}

function SignUpModal({ isOpen, onClose, onSignUpSuccess }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const handleEscape = (e) => e.key === 'Escape' && onClose()
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
      setError(null)
    }
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  async function handleSubmit(e) {
    e.preventDefault()
    const form = e.target
    const payload = {
      first_name: form.signup_first_name.value,
      last_name: form.signup_last_name.value,
      email: form.signup_email.value,
      phone: form.signup_phone.value || null,
      date_of_birth: form.signup_date_of_birth.value,
      username: form.signup_username.value,
      password: form.signup_password.value,
    }
    setError(null)
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/api/signup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include',
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Sign up failed. Please try again.')
        return
      }
      form.reset()
      onSignUpSuccess?.(data)
      onClose()
    } catch {
      setError('Unable to reach server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      aria-modal="true"
      role="dialog"
      aria-labelledby="signup-title"
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md rounded-lg bg-card shadow-xl border border-border p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 id="signup-title" className="font-heading text-xl font-bold text-foreground">
            Sign up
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
        {error && (
          <p className="mb-4 px-3 py-2 rounded-sm bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400 text-sm" role="alert">
            {error}
          </p>
        )}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="signup_first_name" className="block text-sm font-medium text-foreground mb-1.5">
                First name
              </label>
              <input
                id="signup_first_name"
                name="signup_first_name"
                type="text"
                autoComplete="given-name"
                className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                placeholder="Jane"
                required
              />
            </div>
            <div>
              <label htmlFor="signup_last_name" className="block text-sm font-medium text-foreground mb-1.5">
                Last name
              </label>
              <input
                id="signup_last_name"
                name="signup_last_name"
                type="text"
                autoComplete="family-name"
                className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
                placeholder="Doe"
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="signup_email" className="block text-sm font-medium text-foreground mb-1.5">
              Email
            </label>
            <input
              id="signup_email"
              name="signup_email"
              type="email"
              autoComplete="email"
              className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label htmlFor="signup_phone" className="block text-sm font-medium text-foreground mb-1.5">
              Phone
            </label>
            <input
              id="signup_phone"
              name="signup_phone"
              type="tel"
              autoComplete="tel"
              className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
              placeholder="+1 (555) 000-0000"
            />
          </div>
          <div>
            <label htmlFor="signup_date_of_birth" className="block text-sm font-medium text-foreground mb-1.5">
              Date of birth
            </label>
            <input
              id="signup_date_of_birth"
              name="signup_date_of_birth"
              type="date"
              autoComplete="bday"
              className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
              required
            />
          </div>
          <div>
            <label htmlFor="signup_username" className="block text-sm font-medium text-foreground mb-1.5">
              Username
            </label>
            <input
              id="signup_username"
              name="signup_username"
              type="text"
              autoComplete="username"
              className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
              placeholder="janedoe"
              required
            />
          </div>
          <div>
            <label htmlFor="signup_password" className="block text-sm font-medium text-foreground mb-1.5">
              Password
            </label>
            <input
              id="signup_password"
              name="signup_password"
              type="password"
              autoComplete="new-password"
              className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
              placeholder="••••••••"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-60 disabled:pointer-events-none"
          >
            {loading ? 'Signing up…' : 'Sign up'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default function Header() {
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)
  const [signUpOpen, setSignUpOpen] = useState(false)
  const [user, setUser] = useState(() => {
    try {
      const s = localStorage.getItem(USER_STORAGE_KEY)
      return s ? JSON.parse(s) : null
    } catch {
      return null
    }
  })
  const [avatarOpen, setAvatarOpen] = useState(false)
  const avatarRef = useRef(null)
  const settingsMenuItems = getSettingsMenuItems(user)

  const [unreadCount, setUnreadCount] = useState(0)
  const [customerNotifCount, setCustomerNotifCount] = useState(0)
  const [showCustomerBanner, setShowCustomerBanner] = useState(false)
  const [showBanner, setShowBanner] = useState(false)
  const [workerUnreadCount, setWorkerUnreadCount] = useState(0)
  const [showWorkerBanner, setShowWorkerBanner] = useState(false)

  const displayNavLinks = getNavLinksForUser(user)

  useEffect(() => {
    if (!user || user.role !== 'customer') return
    fetch(apiUrl('/api/my-notifications'), { credentials: 'include' })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        const unread = Array.isArray(data) ? data.filter(n => !n.is_read).length : 0
        setCustomerNotifCount(unread)
        if (unread > 0) setShowCustomerBanner(true)
      })
      .catch(() => {})
  }, [user])

  useEffect(() => {
    const role = String(user?.role ?? '').toLowerCase()
    if (!user || role !== 'vet') {
      setUnreadCount(0)
      setShowBanner(false)
      return
    }
    fetch(apiUrl('/api/worker/notifications'), { credentials: 'include' })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        const unread = Array.isArray(data) ? data.filter(n => !n.is_read) : []
        const uniqueAnimals = new Set(unread.map(n => n.animal_id)).size
        setUnreadCount(uniqueAnimals)
        setShowBanner(uniqueAnimals > 0)
      })
      .catch(() => {})
  }, [user])

  useEffect(() => {
    const role = String(user?.role ?? '').toLowerCase()
    if (!user || role !== 'worker') {
      setWorkerUnreadCount(0)
      setShowWorkerBanner(false)
      return
    }
    fetch(apiUrl('/api/worker/notifications'), { credentials: 'include' })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        const unread = Array.isArray(data) ? data.filter(n => !n.is_read) : []
        const uniqueAnimals = new Set(unread.map(n => n.animal_id)).size
        setWorkerUnreadCount(uniqueAnimals)
        setShowWorkerBanner(uniqueAnimals > 0)
      })
      .catch(() => {})
  }, [user])

  useEffect(() => {
    if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_STORAGE_KEY)
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT))
  }, [user])

  useEffect(() => {
    const syncUserFromStorage = () => {
      const usersEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
      try {
        const s = localStorage.getItem(USER_STORAGE_KEY)
        const nextUser = s ? JSON.parse(s) : null
        setUser((prevUser) => (usersEqual(prevUser, nextUser) ? prevUser : nextUser))
      } catch {
        setUser((prevUser) => (prevUser == null ? prevUser : null))
      }
    }
    window.addEventListener('storage', syncUserFromStorage)
    window.addEventListener(AUTH_CHANGED_EVENT, syncUserFromStorage)
    return () => {
      window.removeEventListener('storage', syncUserFromStorage)
      window.removeEventListener(AUTH_CHANGED_EVENT, syncUserFromStorage)
    }
  }, [])

  useEffect(() => {
    if (user) return
    if (location.pathname === '/signin') {
      setSignUpOpen(false)
      setSignInOpen(true)
      return
    }
    if (location.pathname === '/signup') {
      setSignInOpen(false)
      setSignUpOpen(true)
      return
    }
    setSignInOpen(false)
    setSignUpOpen(false)
  }, [location.pathname, user])

  useEffect(() => {
    if (!avatarOpen) return
    const handleClickOutside = (e) => {
      if (avatarRef.current && !avatarRef.current.contains(e.target)) setAvatarOpen(false)
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [avatarOpen])

  async function handleSignOut() {
    try {
      await fetch(apiUrl('/api/signout'), { method: 'POST', credentials: 'include' })
    } catch {
      // ignore
    }
    setUser(null)
    setAvatarOpen(false)
    setMobileOpen(false)
    navigate('/')
  }

  function handleOpenSettings(href = '/settings-profile') {
    setAvatarOpen(false)
    setMobileOpen(false)
    navigate(href)
  }

  return (
    <header className="sticky top-0 z-50 bg-card shadow-md">
      {showBanner && (
  <div className="fixed top-4 right-4 z-[200] max-w-sm w-full bg-red-600 text-white rounded-lg shadow-xl p-4 flex items-start gap-3 animate-in slide-in-from-top">
    <Bell size={20} className="shrink-0 mt-0.5" />
    <div className="flex-1 min-w-0">
      <p className="font-heading font-semibold text-sm">
        {unreadCount} Urgent Sick Report{unreadCount !== 1 ? 's' : ''}
      </p>
      <p className="text-xs text-red-100 mt-0.5">Animals need your attention. Mark 'Read' to dismiss</p>
      <button
        type="button"
        onClick={() => navigate('/vet-dashboard?tab=sickReports')}
        className="mt-2 text-xs font-semibold underline hover:no-underline"
      >
        View sick reports →
      </button>
    </div>
    <button
      type="button"
      onClick={async () => {
        setShowBanner(false)
        try {
          const res = await fetch(apiUrl('/api/worker/notifications'), { credentials: 'include' })
          const data = await res.json()
          if (Array.isArray(data)) {
            await Promise.all(
              data
                .filter(n => !n.is_read)
                .map(n => fetch(apiUrl(`/api/worker/notifications/${n.notification_id}/read`), {
                  method: 'PUT',
                  credentials: 'include'
                }))
            )
          }
          setUnreadCount(0)
              } catch {}
            }}
            className="shrink-0 p-1 hover:bg-red-500 rounded"
            aria-label="Dismiss"
          >
            Read
          </button>
        </div>
      )}
      {showWorkerBanner && (
        <div className="fixed top-4 right-4 z-[200] max-w-sm w-full bg-emerald-600 text-white rounded-lg shadow-xl p-4 flex items-start gap-3 animate-in slide-in-from-top">
          <Bell size={20} className="shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-heading font-semibold text-sm">
              {workerUnreadCount} Animal health update{workerUnreadCount !== 1 ? 's' : ''}
            </p>
            <p className="text-xs text-emerald-100 mt-0.5">
              An animal you reported sick is now healthy. Mark Read to dismiss.
            </p>
            <button
              type="button"
              onClick={() => navigate('/settings-notifications')}
              className="mt-2 text-xs font-semibold underline hover:no-underline"
            >
              View notifications →
            </button>
          </div>
          <button
            type="button"
            onClick={async () => {
              setShowWorkerBanner(false)
              try {
                const res = await fetch(apiUrl('/api/worker/notifications'), { credentials: 'include' })
                const data = await res.json()
                if (Array.isArray(data)) {
                  await Promise.all(
                    data
                      .filter(n => !n.is_read)
                      .map(n => fetch(apiUrl(`/api/worker/notifications/${n.notification_id}/read`), {
                        method: 'PUT',
                        credentials: 'include'
                      }))
                  )
                }
                setWorkerUnreadCount(0)
              } catch {}
            }}
            className="shrink-0 p-1 hover:bg-emerald-500 rounded"
            aria-label="Dismiss"
          >
            Read
          </button>
        </div>
      )}
      {showCustomerBanner && (
        <div className="fixed top-4 right-4 z-[200] max-w-sm w-full bg-orange-500 text-white rounded-lg shadow-xl p-4 flex items-start gap-3">
          <Bell size={20} className="shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-heading font-semibold text-sm">
              {customerNotifCount} Membership Notification{customerNotifCount !== 1 ? 's' : ''}
            </p>
            <p className="text-xs text-orange-100 mt-0.5">Your membership is expiring soon!</p>
            <button
              type="button"
              onClick={() => navigate('/settings-membership')}
              className="mt-2 text-xs font-semibold underline hover:no-underline"
            >
              View membership →
            </button>
          </div>
          <button
            type="button"
            onClick={async () => {
              setShowCustomerBanner(false)
              try {
                const res = await fetch(apiUrl('/api/my-notifications'), { credentials: 'include' })
                const data = await res.json()
                if (Array.isArray(data)) {
                  await Promise.all(
                    data
                      .filter(n => !n.is_read)
                      .map(n => fetch(apiUrl(`/api/my-notifications/${n.notification_id}/read`), {
                        method: 'PUT',
                        credentials: 'include'
                      }))
                  )
                }
                setCustomerNotifCount(0)
              } catch {}
            }}
            className="shrink-0 p-1 hover:bg-orange-400 rounded"
            aria-label="Dismiss"
          >
            Read
          </button>
        </div>
      )}
      <div className="h-16 lg:h-20 max-w-7xl mx-auto px-4 flex items-center justify-between">
        <a href="/" className="header-logo flex items-center gap-3">
          <div
            className="w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-primary flex items-center justify-center shrink-0 overflow-hidden"
          >
            <img
              src="/favicon.svg"
              alt="Zoo logo"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-heading text-xl lg:text-2xl font-bold text-foreground tracking-tight">  
            H-TOWN ZOOTOPIA
          </span>
          
        </a>

        <div className="hidden lg:flex items-center gap-3" ref={avatarRef}>
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAvatarOpen((o) => !o)}
                className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                aria-label="Account menu"
                aria-expanded={avatarOpen}
              >
                {getInitials(user.username)}
              </button>
              {avatarOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-lg bg-card border border-border shadow-lg py-2 z-50 flex flex-col overflow-visible">
                  <div className="px-4 py-2 border-b border-border shrink-0">
                    <p className="text-sm font-medium text-foreground truncate">{user.username}</p>
                    <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                  </div>
                  <div className="flex flex-col shrink-0">
                    {user.role === 'vet' && (
                      <button
                        type="button"
                        onClick={() => { setAvatarOpen(false); navigate('/vet-dashboard') }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left text-foreground hover:bg-muted transition-colors"
                      >
                        <Stethoscope size={16} className="shrink-0" aria-hidden />
                        <span>Vet Dashboard</span>
                      </button>
                    )}
                    {user.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => { setAvatarOpen(false); navigate('/admin/reports') }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left text-foreground hover:bg-muted transition-colors"
                      >
                        <BarChart3 size={16} className="shrink-0" aria-hidden />
                        <span>Admin Reports</span>
                      </button>
                    )}
                    {settingsMenuItems.length > 0 && (
                      <>
                        <div className="px-4 pt-2 pb-1">
                          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Settings sections</p>
                        </div>
                        {settingsMenuItems.map((item) => (
                          <button
                            key={item.href}
                            type="button"
                            onClick={() => handleOpenSettings(item.href)}
                            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left text-foreground hover:bg-muted transition-colors"
                          >
                            <item.icon size={16} className="shrink-0" aria-hidden />
                            <span>{item.label}</span>
                          </button>
                        ))}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left text-foreground hover:bg-muted transition-colors"
                    >
                      <LogOut size={16} className="shrink-0" aria-hidden />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setSignInOpen(true)}
                className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm text-foreground hover:text-primary transition-colors"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => setSignUpOpen(true)}
                className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              >
                Sign up
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden p-2 text-foreground hover:text-primary transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close menu' : 'Toggle menu'}
        >
          {mobileOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      <nav className="hidden lg:block bg-zoo-dark h-12" aria-label="Main navigation">
        <div className="max-w-7xl mx-auto px-4 h-full flex items-center gap-8">
          {displayNavLinks.map((item) => (
            <div key={item.label} className="relative group h-full flex items-center">
              {item.href.startsWith('/') ? (
                <Link
                  to={item.href}
                  className="text-zoo-dark-foreground hover:text-secondary transition-colors text-sm font-medium h-full flex items-center"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  href={item.href}
                  className="text-zoo-dark-foreground hover:text-secondary transition-colors text-sm font-medium h-full flex items-center"
                >
                  {item.label}
                </a>
              )}

              {item.children && (
                <div className="absolute left-0 top-full hidden group-hover:block bg-white shadow-lg min-w-[240px] py-2 z-50 rounded-sm">
                  {item.children.map((child) =>
                    child.href.startsWith('/') ? (
                      <Link
                        key={child.label}
                        to={child.href}
                        className="block px-5 py-3 text-sm text-black hover:bg-gray-100 transition-colors"
                      >
                        {child.label}
                      </Link>
                    ) : (
                      <a
                        key={child.label}
                        href={child.href}
                        className="block px-5 py-3 text-sm text-black hover:bg-gray-100 transition-colors"
                      >
                        {child.label}
                      </a>
                    )
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </nav>

      {mobileOpen && (
        <div className="lg:hidden bg-card border-t border-border shadow-lg">
          <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-4" aria-label="Mobile navigation">
            {displayNavLinks.map((item) => (
              <div key={item.label} className="flex flex-col">
                {item.href.startsWith('/') ? (
                  <Link
                    to={item.href}
                    className="font-heading text-foreground hover:text-primary py-2"
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    href={item.href}
                    className="font-heading text-foreground hover:text-primary py-2"
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </a>
                )}

                {item.children && (
                  <div className="ml-4 flex flex-col border-l border-border pl-4">
                    {item.children.map((child) =>
                      child.href.startsWith('/') ? (
                        <Link
                          key={child.label}
                          to={child.href}
                          className="text-sm text-muted-foreground hover:text-primary py-1.5"
                          onClick={() => setMobileOpen(false)}
                        >
                          {child.label}
                        </Link>
                      ) : (
                        <a
                          key={child.label}
                          href={child.href}
                          className="text-sm text-muted-foreground hover:text-primary py-1.5"
                          onClick={() => setMobileOpen(false)}
                        >
                          {child.label}
                        </a>
                      )
                    )}
                  </div>
                )}
              </div>
            ))}

            <div className="flex flex-col gap-2 pt-4 border-t border-border">
              {user ? (
                <>
                  <div className="flex items-center gap-3 py-2 px-2">
                    <div
                      className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm"
                      aria-hidden
                    >
                      {getInitials(user.username)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{user.username}</p>
                      <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                    </div>
                  </div>
                  {user.role === 'vet' && (
                    <button
                      type="button"
                      className="font-heading text-sm font-semibold tracking-wider py-2.5 rounded-sm text-foreground text-center hover:bg-muted flex items-center justify-center gap-2"
                      onClick={() => { setMobileOpen(false); navigate('/vet-dashboard') }}
                    >
                      <Stethoscope size={18} />
                      Vet Dashboard
                    </button>
                  )}
                  {user.role === 'admin' && (
                    <button
                      type="button"
                      className="font-heading text-sm font-semibold tracking-wider py-2.5 rounded-sm text-foreground text-center hover:bg-muted flex items-center justify-center gap-2"
                      onClick={() => { setMobileOpen(false); navigate('/admin/reports') }}
                    >
                      <BarChart3 size={18} />
                      Admin Reports
                    </button>
                  )}
                  {settingsMenuItems.length > 0 && (
                    <div className="rounded-sm border border-border p-2">
                      <p className="px-2 pb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Settings sections</p>
                      <div className="flex flex-col gap-1">
                        {settingsMenuItems.map((item) => (
                          <button
                            key={item.href}
                            type="button"
                            className="font-heading text-sm font-semibold tracking-wider py-2 rounded-sm text-foreground text-center hover:bg-muted flex items-center justify-center gap-2"
                            onClick={() => handleOpenSettings(item.href)}
                          >
                            <item.icon size={18} />
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    className="font-heading text-sm font-semibold tracking-wider py-2.5 rounded-sm text-foreground text-center hover:bg-muted flex items-center justify-center gap-2"
                    onClick={handleSignOut}
                  >
                    <LogOut size={18} />
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="font-heading text-sm font-semibold tracking-wider py-2.5 rounded-sm text-foreground text-center hover:text-primary"
                    onClick={() => { setMobileOpen(false); setSignInOpen(true) }}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    className="font-heading text-sm font-semibold tracking-wider py-2.5 rounded-sm bg-primary text-primary-foreground text-center hover:opacity-90"
                    onClick={() => { setMobileOpen(false); setSignUpOpen(true) }}
                  >
                    Sign up
                  </button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}

      <SignInModal
        isOpen={signInOpen}
        onClose={() => {
          setSignInOpen(false)
          if (location.pathname === '/signin') navigate('/')
        }}
        onOpenSignUp={() => {
          setSignInOpen(false)
          if (location.pathname === '/signin') {
            navigate('/signup')
          } else {
            setSignUpOpen(true)
          }
        }}
        onSignInSuccess={(data) => {
          setUser(data)
          if (location.pathname === '/signin' || location.pathname === '/signup') navigate('/')
        }}
      />
      <SignUpModal
        isOpen={signUpOpen}
        onClose={() => {
          setSignUpOpen(false)
          if (location.pathname === '/signup') navigate('/')
        }}
        onSignUpSuccess={(data) => {
          setUser(data)
          if (location.pathname === '/signin' || location.pathname === '/signup') navigate('/')
        }}
      />
    </header>
  )
}