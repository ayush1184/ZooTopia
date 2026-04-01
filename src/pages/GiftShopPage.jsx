import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, Gift, MapPin, Plus, Minus, ShoppingCart, X, CheckCircle } from 'lucide-react'

const USER_STORAGE_KEY = 'zootopia_user'

function formatTime(value) {
  if (!value) return '—'
  const s = String(value)
  return s.length >= 5 ? s.slice(0, 5) : s
}

function formatMoney(value) {
  return `$${Number(value).toFixed(2)}`
}

function CartPanel({ cart, products, shops, onUpdateQty, onCheckout, checkoutState }) {
  const [selectedShop, setSelectedShop] = useState('')

  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const p = products.find((p) => p.product_id === Number(id))
      return p ? { ...p, qty } : null
    })
    .filter(Boolean)

  const total = cartItems.reduce((sum, i) => sum + Number(i.product_price) * i.qty, 0)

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
                    {formatMoney(item.product_price)} each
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
            <div className="text-sm font-semibold text-foreground">
              Total: {formatMoney(total)}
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
            {checkoutState.error && (
              <p className="text-xs text-red-600 dark:text-red-400">{checkoutState.error}</p>
            )}
            {checkoutState.success && (
              <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Order placed!
              </p>
            )}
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

  const user = (() => {
    try {
      const s = localStorage.getItem(USER_STORAGE_KEY)
      return s ? JSON.parse(s) : null
    } catch {
      return null
    }
  })()
  const isCustomer = user?.customer_id != null

  useEffect(() => {
    let cancelled = false

    async function fetchAll() {
      try {
        const requests = []

        const shopPromise = fetch('/api/giftshops', { credentials: 'include' })
          .then(async (res) => {
            if (!res.ok) {
              const fallback = await fetch('/api/gift-shops', { credentials: 'include' })
              return fallback
            }
            return res
          })

        requests.push(shopPromise)

        if (isCustomer) {
          requests.push(fetch('/api/products?category=Gift', { credentials: 'include' }))
        }

        const responses = await Promise.all(requests)

        if (cancelled) return

        if (!responses[0].ok) {
          const data = await responses[0].json().catch(() => ({}))
          setError(data.error || 'Failed to load gift shops')
          return
        }

        const shopsData = await responses[0].json()
        setGiftShops(Array.isArray(shopsData) ? shopsData : [])

        if (isCustomer && responses[1]) {
          if (responses[1].ok) {
            const prodData = await responses[1].json()
            setProducts(Array.isArray(prodData) ? prodData : [])
          }
        }

        setError(null)
      } catch {
        if (!cancelled) setError('Unable to reach server.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchAll()
    return () => {
      cancelled = true
    }
  }, [isCustomer])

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
      const res = await fetch('/api/transactions', {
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
        setCheckoutState({ loading: false, error: data.error || 'Checkout failed', success: false })
        return
      }
      setCart({})
      setCheckoutState({ loading: false, error: null, success: true })
      setTimeout(() => setCheckoutState((s) => ({ ...s, success: false })), 4000)
    } catch {
      setCheckoutState({ loading: false, error: 'Unable to reach server.', success: false })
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

      {!isCustomer ? (
        <div className="bg-muted/50 border border-border rounded-lg p-6 text-center text-muted-foreground text-sm">
          <Gift className="w-8 h-8 mx-auto mb-2 text-primary/60" />
          <p>Sign in as a customer to browse and purchase items from our gift shops.</p>
        </div>
      ) : products.length > 0 ? (
        <div>
          <h2 className="font-heading text-2xl font-bold text-foreground mb-1">Shop Gift Items</h2>
          <p className="text-muted-foreground text-sm mb-6">
            Add items to your cart, then select a gift shop at checkout.
          </p>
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
                        {formatMoney(p.product_price)}
                      </span>
                    </div>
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
        />
      )}
    </div>
  )
}