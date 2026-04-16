import { useEffect, useState } from 'react'
import { AUTH_CHANGED_EVENT, getStoredUser, USER_STORAGE_KEY } from '../ticketCart'

/**
 * Client user snapshot from localStorage, kept in sync when anyone signs in/out
 * (same tab via {@link AUTH_CHANGED_EVENT}, other tabs via `storage`).
 */
export function useStoredUser() {
  const [user, setUser] = useState(() => getStoredUser())

  useEffect(() => {
    function sync() {
      setUser(getStoredUser())
    }
    window.addEventListener(AUTH_CHANGED_EVENT, sync)
    function onStorage(e) {
      if (e.key === USER_STORAGE_KEY || e.key === null) sync()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, sync)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return user
}
