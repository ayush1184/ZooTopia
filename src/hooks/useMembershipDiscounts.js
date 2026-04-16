import { useEffect, useState } from 'react'
import { apiUrl } from '../apiBase'
import { MEMBERSHIP_CHANGED_EVENT } from '../ticketCart'

const IDLE = {
  loading: false,
  tier: null,
  tickets: 0,
  gift_shop: 0,
  food_stand: 0,
}

/**
 * Loads active member discount rates for the signed-in customer (latest membership row).
 * @param {boolean} enabled — e.g. customerId != null
 */
export function useMembershipDiscounts(enabled) {
  const [state, setState] = useState(() => ({
    ...IDLE,
    loading: Boolean(enabled),
  }))

  useEffect(() => {
    if (!enabled) {
      setState(IDLE)
      return
    }

    let cancelled = false

    async function load() {
      setState((s) => ({ ...s, loading: true }))
      try {
        const res = await fetch(apiUrl('/api/membership-discounts'), { credentials: 'include' })
        const data = await res.json().catch(() => ({}))
        if (cancelled) return
        if (!res.ok) {
          setState(IDLE)
          return
        }
        const d = data.discounts || {}
        setState({
          loading: false,
          tier: data.tier ?? null,
          tickets: Number(d.tickets) || 0,
          gift_shop: Number(d.gift_shop) || 0,
          food_stand: Number(d.food_stand) || 0,
        })
      } catch {
        if (!cancelled) setState(IDLE)
      }
    }

    load()

    function onMembershipChanged() {
      load()
    }
    window.addEventListener(MEMBERSHIP_CHANGED_EVENT, onMembershipChanged)

    return () => {
      cancelled = true
      window.removeEventListener(MEMBERSHIP_CHANGED_EVENT, onMembershipChanged)
    }
  }, [enabled])

  return state
}
