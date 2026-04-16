import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { apiUrl } from '../apiBase'
import MemberPriceDisplay from '../components/MemberPriceDisplay'
import { useMembershipDiscounts } from '../hooks/useMembershipDiscounts'
import { useStoredUser } from '../hooks/useStoredUser'
import { ShoppingBag, Gift, MapPin, Plus, Minus, ShoppingCart, X } from 'lucide-react'

function formatTime(value) {
  if (!value) return '—'
  const s = String(value)
  return s.length >= 5 ? s.slice(0, 5) : s
}

function formatMoney(value) {
  return `$${Number(value).toFixed(2)}`
}

function unitAfterDiscount(unitPrice, discountFraction) {
  const u = Number(unitPrice)
  const f = Number(discountFraction) || 0
  if (!Number.isFinite(u) || f <= 0) return u
  return Math.round(u * (1 - f) * 100) / 100
}

function CartPanel({ cart, products, shops, onUpdateQty, onCheckout, checkoutState, giftShopDiscountPct }) {
  const [selectedShop, setSelectedShop] = useState('')

  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const p = products.find((p) => p.product_id === Number(id))
      return p ? { ...p, qty } : null
    })
    .filter(Boolean)

  const total = cartItems.reduce(
    (sum, i) => sum + unitAfterDiscount(i.product_price, giftShopDiscountPct) * i.qty,
    0,
  )

  if (cartItems.length === 0) return null

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-card border-t border-border shadow-2xl">
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex items-start gap-6 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-3">
              <ShoppingCart className="w-5 h-5 text-primary" />
              <h3 className="font-heading font-semibold text-foreground">Your Cart</h3>
            </div>
            <ul className="flex flex-col gap-1.5 max-h-36 overflow-y-auto pr-1">
              {cartItems.map((item) => (
                <li key={item.product_id} className="flex items-center gap-3 text-sm">
                  <span className="flex-1 truncate text-foreground">{item.name}</span>
                  <span className="text-muted-foreground shrink-0">
                    <MemberPriceDisplay amount={item.product_price} discountFraction={giftShopDiscountPct} /> each
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.product_id, item.qty - 1)}
                      className="w-6 h-6 rounded border border-border flex items-center justify-center hover:bg-muted transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-medium">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.product_id, item.qty + 1)}
                      className="w-6 h-6 rounded border border-border flex items-center justify-center hover:bg-muted transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3 shrink-0 min-w-[200px]">
            <div className="text-sm font-semibold text-foreground tabular-nums">
              Total:{' '}
              {giftShopDiscountPct > 0 ? (
                <>
                  <span className="line-through text-muted-foreground font-normal mr-2">
                    {formatMoney(
                      cartItems.reduce((sum, i) => sum + Number(i.product_price) * i.qty, 0),
                    )}
                  </span>
                  <span className="text-primary">{formatMoney(total)}</span>
                </>
              ) : (
                formatMoney(total)
              )}
            </div>
            <select
              value={selectedShop}
              onChange={(e) => setSelectedShop(e.target.value)}
              className="w-full px-3 py-2 rounded-sm border border-border bg-background text-foreground text-sm focus:ring-2 focus:ring-ring"
            >
              <option value="">Select a gift shop…</option>
              {shops.map((s) => (
                <option key={s.gift_shop_id} value={s.gift_shop_id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedShop || checkoutState.loading}
              onClick={() => onCheckout(Number(selectedShop), cartItems)}
              className="font-heading text-sm font-semibold tracking-wider px-5 py-2.5 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 disabled:pointer-events-none"
            >
              {checkoutState.loading ? 'Placing order…' : 'Checkout'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function GiftShopPage() {
  const [giftShops, setGiftShops] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [cart, setCart] = useState({})
  const [checkoutState, setCheckoutState] = useState({ loading: false, error: null, success: false })
  const [toast, setToast] = useState(null)

  const user = useStoredUser()
  const isCustomer = user?.customer_id != null
  const memberDiscounts = useMembershipDiscounts(isCustomer)

  useEffect(() => {
    let cancelled = false

    async function fetchAll() {
      try {
        const [shopsRes, prodRes] = await Promise.all([
          fetch(apiUrl('/api/gift-shops'), { credentials: 'include' }),
          fetch(apiUrl('/api/products?category=Gift'), { credentials: 'include' }),
        ])
        if (cancelled) return

        if (!shopsRes.ok) {
          const data = await shopsRes.json().catch(() => ({}))
          setError(data.error || 'Failed to load gift shops')
          return
        }
        const shopsData = await shopsRes.json()
        setGiftShops(Array.isArray(shopsData) ? shopsData : [])

        if (prodRes.ok) {
          const prodData = await prodRes.json()
          setProducts(Array.isArray(prodData) ? prodData : [])
        } else {
          setProducts([])
        }
        setError(null)
      } catch {
        if (!cancelled) setError('Unable to reach server.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchAll()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(t)
  }, [toast])

  function updateQty(productId, qty) {
    setCart((prev) => {
      if (qty <= 0) {
        const next = { ...prev }
        delete next[productId]
        return next
      }
      return { ...prev, [productId]: qty }
    })
  }

  async function handleCheckout(venueId, cartItems) {
    setCheckoutState({ loading: true, error: null, success: false })
    try {
      const res = await fetch(apiUrl('/api/transactions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          venue_type: 'gift_shop',
          venue_id: venueId,
          items: cartItems.map((i) => ({ product_id: i.product_id, quantity: i.qty })),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const errorText = data.error || 'Checkout failed'
        setCheckoutState({ loading: false, error: errorText, success: false })
        setToast({ kind: 'error', message: errorText })
        return
      }
      setCart({})
      setCheckoutState({ loading: false, error: null, success: true })
      setToast({ kind: 'success', message: 'Gift shop checkout successful.' })
      setTimeout(() => setCheckoutState((s) => ({ ...s, success: false })), 250)
    } catch {
      const errorText = 'Unable to reach server.'
      setCheckoutState({ loading: false, error: errorText, success: false })
      setToast({ kind: 'error', message: errorText })
    }
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center">
        <div
          className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"
          aria-hidden
        />
        <span className="sr-only">Loading gift shops…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="bg-card border border-border rounded-lg p-6 text-center">
          <p className="text-muted-foreground mb-4">{error}</p>
          <Link to="/" className="text-sm font-medium text-primary hover:underline">
            Back to home
          </Link>
        </div>
      </div>
    )
  }

  const hasCart = Object.values(cart).some((q) => q > 0)

  return (
    <div className={`max-w-6xl mx-auto px-4 py-8 ${hasCart ? 'pb-40' : ''}`}>
      <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Gift Shops</h1>
      <p className="text-muted-foreground mb-8">
        Pick up souvenirs and essentials during your visit. Browse seasonal goodies across Zootopia.
      </p>

      {giftShops.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground">
          No gift shops are listed yet. Check back soon.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-10">
          {giftShops.map((s) => (
            <li key={s.gift_shop_id}>
              <Link
                to={`/giftshops/${s.gift_shop_id}`}
                className="block h-full bg-card border border-border rounded-lg p-5 hover:border-primary/50 hover:shadow-md transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center shrink-0 relative group-hover:bg-primary/25 transition-colors"
                    aria-hidden
                  >
                    <ShoppingBag className="w-6 h-6 text-primary" />
                    {/* Keep the other icon choice too (subtle overlay). */}
                    <Gift className="w-4 h-4 text-primary/60 absolute -right-1 -bottom-1" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-heading text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                      {s.name}
                    </h2>

                    <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{s.location}</span>
                    </div>
                    <p className="mt-2 text-xs text-foreground/80">
                      Hours:{' '}
                      <span className="font-medium text-foreground">
                        {formatTime(s.opening_time)} - {formatTime(s.closing_time)}
                      </span>
                    </p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {products.length > 0 ? (
        <div>
          <h2 className="font-heading text-2xl font-bold text-foreground mb-1">
            {isCustomer ? 'Shop Gift Items' : 'Gift shop items'}
          </h2>
          <p className="text-muted-foreground text-sm mb-6">
            {isCustomer
              ? 'Add items to your cart, then select a gift shop at checkout.'
              : 'Browse what we sell. Sign in as a customer to add items to your cart and purchase.'}
          </p>
          {!isCustomer && (
            <div className="mb-6 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground">
              <Link to="/signin" className="font-medium text-primary hover:underline">
                Sign in
              </Link>{' '}
              to purchase. Guest visitors can browse the catalog only.
            </div>
          )}
          {isCustomer &&
            !memberDiscounts.loading &&
            memberDiscounts.tier &&
            memberDiscounts.gift_shop > 0 && (
            <div
              className="mb-6 rounded-lg border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-foreground"
              role="status"
            >
              <span className="font-medium capitalize">{memberDiscounts.tier}</span> membership:{' '}
              <span className="text-muted-foreground">
                {Math.round(memberDiscounts.gift_shop * 100)}% off gift shop items at checkout.
              </span>
            </div>
          )}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => {
              const qty = cart[p.product_id] || 0
              return (
                <li key={p.product_id}>
                  <div className="h-full bg-card border border-border rounded-lg p-5 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-heading text-base font-semibold text-foreground">{p.name}</h3>
                        {p.description && (
                          <p className="text-xs text-muted-foreground mt-0.5">{p.description}</p>
                        )}
                      </div>
                      <span className="shrink-0 font-semibold text-primary text-sm">
                        <MemberPriceDisplay
                          amount={p.product_price}
                          discountFraction={isCustomer ? memberDiscounts.gift_shop : 0}
                        />
                      </span>
                    </div>
                    {isCustomer && (
                      <div className="flex items-center gap-2 mt-auto">
                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => updateQty(p.product_id, 1)}
                            className="flex items-center gap-1.5 font-heading text-sm font-semibold tracking-wider px-4 py-2 rounded-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add to cart
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateQty(p.product_id, qty - 1)}
                              className="w-8 h-8 rounded border border-border flex items-center justify-center hover:bg-muted transition-colors"
                              aria-label="Decrease quantity"
                            >
                              {qty === 1 ? <X className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                            </button>
                            <span className="w-6 text-center font-semibold text-foreground">{qty}</span>
                            <button
                              type="button"
                              onClick={() => updateQty(p.product_id, qty + 1)}
                              className="w-8 h-8 rounded border border-border flex items-center justify-center hover:bg-muted transition-colors"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      <div className="mt-8">
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          Back to home
        </Link>
      </div>

      {isCustomer && (
        <CartPanel
          cart={cart}
          products={products}
          shops={giftShops}
          onUpdateQty={updateQty}
          onCheckout={handleCheckout}
          checkoutState={checkoutState}
          giftShopDiscountPct={memberDiscounts.gift_shop}
        />
      )}
      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 z-[100] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-lg border px-4 py-3 text-sm shadow-lg animate-fade-in ${
            toast.kind === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-red-200 bg-red-50 text-red-950'
          }`}
          role="status"
          aria-live="polite"
        >
          <p>{toast.message}</p>
        </div>
      )}
    </div>
  )
}
