/**
 * Central app store. All data lives in localStorage for this local build.
 * Every action is a plain function, so this file can later be swapped for API
 * calls (REST / Firebase / Supabase) without touching the pages.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createSeed, DB_VERSION } from '../data/seed.js'
import { uid } from '../lib/format.js'
import { api } from '../lib/api.js'
import { migrateDb } from './migrate.js'
import { stockKey, totalStock, variantStock, effPrice, computeTotals, isCampaignLive, gstRateOf } from '../lib/pricing.js'
import { useToast } from './ToastContext.jsx'
import { ArtStylesCtx } from '../lib/recolor.js'

const DB_KEY = 'emerme.db.v1'
const SESSION_KEY = 'emerme.session.v1'
const EMPTY_SESSION = { userId: null, admin: false, cart: [], wishlist: [], recentSearches: [] }

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const db = migrateDb(JSON.parse(raw))
      if (db.version === DB_VERSION) return { reviews: [], ...db }
    }
  } catch { /* fall through to seed */ }
  return { reviews: [], ...createSeed() }
}

function loadSession() {
  try {
    return { ...EMPTY_SESSION, ...JSON.parse(localStorage.getItem(SESSION_KEY) || '{}') }
  } catch {
    return EMPTY_SESSION
  }
}

const StoreCtx = createContext(null)

export function StoreProvider({ children }) {
  const { toast } = useToast()
  const [db, setDb] = useState(loadDb)
  const [session, setSession] = useState(loadSession)
  const dbRef = useRef(db)
  const sessionRef = useRef(session)

  // Synchronous updaters (safe under StrictMode, and let actions return results).
  const updateDb = useCallback((fn) => {
    const next = fn(dbRef.current)
    dbRef.current = next
    setDb(next)
    return next
  }, [])
  const updateSession = useCallback((fn) => {
    const next = fn(sessionRef.current)
    sessionRef.current = next
    setSession(next)
    return next
  }, [])

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db))
    } catch {
      toast('Browser storage is full. Use smaller images or remove some.', 'error')
    }
  }, [db, toast])
  useEffect(() => {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)) } catch { /* ignore */ }
  }, [session])

  // Keep multiple tabs in sync (e.g. admin panel in one tab, shop in another)
  useEffect(() => {
    const onStorage = (e) => {
      if (!e.newValue) return
      try {
        if (e.key === DB_KEY) { dbRef.current = JSON.parse(e.newValue); setDb(dbRef.current) }
        if (e.key === SESSION_KEY) { sessionRef.current = { ...EMPTY_SESSION, ...JSON.parse(e.newValue) }; setSession(sessionRef.current) }
      } catch { /* ignore */ }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // ------------------------------------------------------------ helpers
  const notify = (d, n) => ({
    ...d,
    notifications: [{ id: uid('n'), read: false, at: new Date().toISOString(), ...n }, ...d.notifications].slice(0, 100),
  })

  /** Applies stock change for order items. sign = -1 reduce, +1 restore. */
  const applyStock = (d, items, sign) => {
    const low = Number(d.settings.inventory.lowStock || 5)
    let next = d
    const alerts = []
    const products = d.products.map((p) => {
      const mine = items.filter((it) => it.productId === p.id)
      if (!mine.length) return p
      const stock = { ...p.stock }
      mine.forEach((it) => {
        const k = stockKey(it.size, it.color)
        stock[k] = Math.max(0, Number(stock[k] || 0) + sign * it.qty)
      })
      const np = { ...p, stock }
      if (sign < 0) {
        const t = totalStock(np)
        if (t === 0) alerts.push({ type: 'stock', title: 'Out of stock', body: `${p.name} is now out of stock`, link: '/admin/inventory' })
        else if (t <= low) alerts.push({ type: 'stock', title: 'Low stock alert', body: `${p.name} has only ${t} left`, link: '/admin/inventory' })
      }
      return np
    })
    next = { ...next, products }
    alerts.forEach((a) => { next = notify(next, a) })
    return next
  }

  const hasStockFor = (d, items) =>
    items.every((it) => {
      const p = d.products.find((x) => x.id === it.productId)
      return p && variantStock(p, it.size, it.color) >= it.qty
    })

  // ------------------------------------------------------------ derived
  const user = useMemo(() => db.users.find((u) => u.id === session.userId) || null, [db.users, session.userId])

  const categories = useMemo(
    () => [...db.categories].sort((a, b) => a.order - b.order),
    [db.categories],
  )
  const activeCategories = useMemo(() => categories.filter((c) => c.active), [categories])

  const visibleProducts = useMemo(() => {
    const hideOut = db.settings.inventory.outOfStock === 'hide'
    const activeCats = new Set(activeCategories.map((c) => c.id))
    return db.products.filter((p) => p.active && activeCats.has(p.categoryId) && (!hideOut || totalStock(p) > 0))
  }, [db.products, db.settings.inventory.outOfStock, activeCategories])

  const activeCampaign = useMemo(() => db.campaigns.find((c) => isCampaignLive(c)) || null, [db.campaigns])

  const cartLines = useMemo(
    () =>
      (user?.cart || [])
        .map((l) => {
          const product = db.products.find((p) => p.id === l.productId)
          if (!product) return null
          const colorObj = product.colors.find((c) => c.name === l.color)
          return { ...l, product, colorHex: colorObj?.hex, available: variantStock(product, l.size, l.color) }
        })
        .filter(Boolean),
    [user, db.products],
  )
  const cartCount = cartLines.reduce((a, l) => a + l.qty, 0)

  // ------------------------------------------------------------ cart & wishlist
  // Both are saved on the customer's account, so they survive logout and login.
  const currentUser = () => dbRef.current.users.find((x) => x.id === sessionRef.current.userId)
  const setCart = (fn) => updateUser({ cart: fn(currentUser()?.cart || []) })

  const addToCart = (productId, size, color, qty = 1, partColors = {}) => {
    const me = currentUser()
    if (!me) return { ok: false, needLogin: true, error: 'Please login to add items to your cart' }
    const p = dbRef.current.products.find((x) => x.id === productId)
    if (!p) return { ok: false, error: 'Product not found' }
    const avail = variantStock(p, size, color)
    // The same product with different part colours is a different line in the cart
    const mix = Object.entries(partColors || {}).filter(([, v]) => v).sort(([a], [b]) => (a < b ? -1 : 1))
    const key = `${productId}|${size}|${color}${mix.length ? `|${mix.map(([k, v]) => `${k}:${v}`).join(',')}` : ''}`
    const existing = (me.cart || []).find((l) => l.key === key)
    const want = (existing?.qty || 0) + qty
    if (avail <= 0) return { ok: false, error: 'This size/colour is out of stock' }
    if (want > avail) return { ok: false, error: `Only ${avail} left in stock` }
    setCart((cart) => (existing ? cart.map((l) => (l.key === key ? { ...l, qty: want } : l)) : [...cart, { key, productId, size, color, qty, ...(mix.length ? { partColors: Object.fromEntries(mix) } : {}) }]))
    return { ok: true }
  }
  const updateCartQty = (key, qty) =>
    setCart((cart) => (qty <= 0 ? cart.filter((l) => l.key !== key) : cart.map((l) => (l.key === key ? { ...l, qty } : l))))
  const removeFromCart = (key) => setCart((cart) => cart.filter((l) => l.key !== key))
  const clearCart = () => setCart(() => [])
  const toggleWishlist = (id) => {
    const list = currentUser()?.wishlist || []
    const has = list.includes(id)
    updateUser({ wishlist: has ? list.filter((x) => x !== id) : [id, ...list] })
    return !has
  }
  /** Moves a cart/wishlist saved by the earlier version (in the session) onto the account. */
  const adoptSessionCart = () => {
    const { cart = [], wishlist = [] } = sessionRef.current
    const me = currentUser()
    if (!me || (!cart.length && !wishlist.length)) return
    const mine = me.cart || []
    updateUser({
      cart: [...mine, ...cart.filter((l) => !mine.some((m) => m.key === l.key))],
      wishlist: [...new Set([...(me.wishlist || []), ...wishlist])],
    })
    updateSession((s) => ({ ...s, cart: [], wishlist: [] }))
  }
  useEffect(() => { adoptSessionCart() }, [])
  const addRecentSearch = (q) => {
    const v = q.trim()
    if (!v) return
    updateSession((s) => ({ ...s, recentSearches: [v, ...s.recentSearches.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 6) }))
  }
  const clearRecentSearches = () => updateSession((s) => ({ ...s, recentSearches: [] }))

  // ------------------------------------------------------------ customer auth
  // The auth server owns identity and passwords; this keeps the shopping profile
  // (addresses, phone) for that account, matched by email.
  const signIn = ({ token, user: account }) => {
    // The admin account goes to the console only: it is not listed or logged in as a customer.
    if (account.isAdmin) {
      updateSession((s) => ({ ...s, admin: true, adminToken: token, userId: null, token: null }))
      return { ...account, isAdmin: true }
    }
    const existing = dbRef.current.users.find((u) => u.email === account.email)
    const { passwordHash, ...rest } = existing || {}
    const u = {
      phone: '', addresses: [], createdAt: account.createdAt, ...rest,
      id: existing?.id || account.id, name: existing?.name || account.name, email: account.email, hasPassword: account.hasPassword,
    }
    updateDb((d) => {
      if (existing) return { ...d, users: d.users.map((x) => (x.id === u.id ? u : x)) }
      return notify({ ...d, users: [...d.users, u] }, { type: 'customer', title: 'New customer signup', body: `${u.name} created an account`, link: `/admin/customers/${u.id}` })
    })
    updateSession((s) => ({ ...s, userId: u.id, token, admin: false, adminToken: null }))
    adoptSessionCart()
    return u
  }
  const logout = () => {
    const { token } = sessionRef.current
    if (token) api('logout', {}, token)
    updateSession((s) => ({ ...s, userId: null, token: null }))
  }

  // Someone who signed in before their address became the admin address is still held as a
  // customer in this browser. Ask the server once, and move them to the admin session.
  useEffect(() => {
    const { token, userId } = sessionRef.current
    if (!token || !userId) return
    api('me', undefined, token).then((r) => {
      if (!r.ok || !r.user.isAdmin || sessionRef.current.token !== token) return
      updateDb((d) => ({ ...d, users: d.users.filter((u) => u.id !== userId || d.orders.some((o) => o.userId === userId)) }))
      updateSession((s) => ({ ...s, admin: true, adminToken: token, userId: null, token: null }))
    })
  }, [])

  // An admin session is only as good as the server says: drop one left over from an old admin ID.
  useEffect(() => {
    const { admin, adminToken } = sessionRef.current
    if (!admin) return
    const drop = () => updateSession((s) => ({ ...s, admin: false, adminToken: null }))
    if (!adminToken) return void drop()
    api('me', undefined, adminToken).then((r) => {
      if (r.ok && !r.user.isAdmin && sessionRef.current.adminToken === adminToken) drop()
    })
  }, [])

  const updateUser = (patch) =>
    updateDb((d) => ({ ...d, users: d.users.map((u) => (u.id === sessionRef.current.userId ? { ...u, ...patch } : u)) }))

  const updateProfile = ({ name, phone }) => {
    updateUser({ name: name.trim(), phone: phone.trim() })
    return { ok: true }
  }
  const changePassword = async (oldPassword, newPassword) => {
    const r = await api('password', { oldPassword, newPassword }, sessionRef.current.token)
    if (r.ok) updateUser({ hasPassword: true })
    return r
  }
  const saveAddress = (addr) => {
    const u = dbRef.current.users.find((x) => x.id === sessionRef.current.userId)
    if (!u) return null
    const id = addr.id || uid('a')
    let addresses = addr.id ? u.addresses.map((a) => (a.id === id ? { ...addr } : a)) : [...u.addresses, { ...addr, id }]
    if (addr.isDefault || addresses.length === 1) addresses = addresses.map((a) => ({ ...a, isDefault: a.id === id }))
    updateUser({ addresses })
    return id
  }
  const deleteAddress = (id) => {
    const u = dbRef.current.users.find((x) => x.id === sessionRef.current.userId)
    if (!u) return
    let addresses = u.addresses.filter((a) => a.id !== id)
    if (addresses.length && !addresses.some((a) => a.isDefault)) addresses = addresses.map((a, i) => ({ ...a, isDefault: i === 0 }))
    updateUser({ addresses })
  }

  // ------------------------------------------------------------ orders
  const findCoupon = (code) =>
    code ? dbRef.current.coupons.find((c) => c.code.toUpperCase() === code.trim().toUpperCase()) || null : null

  const createOrder = ({ address, paymentMethod, couponCode }) => {
    const d = dbRef.current
    const u = d.users.find((x) => x.id === sessionRef.current.userId)
    if (!u) return { ok: false, error: 'Please login to continue' }
    const lines = cartLines
    if (!lines.length) return { ok: false, error: 'Your cart is empty' }
    const t0 = { gst: d.settings.gst?.enabled }
    const items = lines.map((l) => ({
      productId: l.product.id, name: l.product.name, sku: l.product.sku, art: l.product.art, image: l.product.colorImages?.[l.color]?.[0] || (l.product.useDesign ? '' : l.product.images?.[0]) || '',
      size: l.size, color: l.color, colorHex: l.colorHex, ...(l.partColors ? { partColors: l.partColors } : {}), qty: l.qty, price: effPrice(l.product), gstRate: t0.gst ? gstRateOf(l.product, d.settings) : null, hsn: l.product.hsn || '', mrp: l.product.mrp, costPrice: l.product.costPrice || 0,
    }))
    if (!hasStockFor(d, items)) return { ok: false, error: 'Some items are no longer available in the selected quantity. Please review your cart.' }
    const coupon = findCoupon(couponCode)
    const t = computeTotals(lines, coupon, d.settings, paymentMethod)
    const appliedCoupon = coupon && !t.couponError ? coupon.code : ''
    const n = d.counters.order + 1
    const now = new Date().toISOString()
    const order = {
      id: 'EMERME' + n, invoiceNo: '', userId: u.id, customerName: u.name, customerEmail: u.email, customerPhone: u.phone || address.phone,
      items, subtotal: t.subtotal, couponCode: appliedCoupon, couponOff: t.couponOff, shipping: t.shipping, codCharge: t.codCharge, total: t.total, gst: t.gst,
      address, paymentMethod, paymentStatus: paymentMethod === 'cod' ? 'cod' : 'unpaid', transactionId: '',
      status: 'Pending', timeline: [{ status: 'Pending', at: now }], createdAt: now,
    }
    updateDb((x) => ({ ...x, orders: [order, ...x.orders], counters: { ...x.counters, order: n } }))
    if (paymentMethod === 'cod') confirmOrder(order.id)
    return { ok: true, order }
  }

  /** Marks the order confirmed: assigns invoice, reduces stock, uses coupon, clears cart, notifies admin. */
  const confirmOrder = (orderId, patch = {}) => {
    let result = { ok: true }
    updateDb((d) => {
      const o = d.orders.find((x) => x.id === orderId)
      if (!o) { result = { ok: false, error: 'Order not found' }; return d }
      if (!hasStockFor(d, o.items)) { result = { ok: false, error: 'Sorry, an item went out of stock' }; return d }
      const inv = d.counters.invoice + 1
      let next = applyStock(d, o.items, -1)
      next = {
        ...next,
        counters: { ...next.counters, invoice: inv },
        coupons: o.couponCode ? next.coupons.map((c) => (c.code === o.couponCode ? { ...c, used: (c.used || 0) + 1 } : c)) : next.coupons,
        orders: next.orders.map((x) =>
          x.id === orderId ? { ...x, ...patch, invoiceNo: `${d.settings.invoice.prefix}-${new Date().getFullYear()}-${String(inv).padStart(4, '0')}` } : x,
        ),
      }
      return notify(next, { type: 'order', title: 'New order received', body: `Order ${o.id} · ₹${o.total} by ${o.customerName}`, link: `/admin/orders/${o.id}` })
    })
    if (result.ok) clearCart()
    return result
  }

  const completePayment = (orderId, method) => {
    const o = dbRef.current.orders.find((x) => x.id === orderId)
    if (!o) return { ok: false, error: 'Order not found' }
    if (o.paymentStatus === 'paid') return { ok: true }
    return confirmOrder(orderId, { paymentStatus: 'paid', paymentMode: method, transactionId: 'pay_test_' + Math.random().toString(36).slice(2, 12) })
  }
  const failPayment = (orderId) =>
    updateDb((d) => ({ ...d, orders: d.orders.map((o) => (o.id === orderId && o.paymentStatus !== 'paid' ? { ...o, paymentStatus: 'failed' } : o)) }))

  const updateOrderStatus = (orderId, status) =>
    updateDb((d) => {
      const o = d.orders.find((x) => x.id === orderId)
      if (!o || o.status === status) return d
      const confirmed = ['paid', 'cod'].includes(o.paymentStatus)
      let next = d
      let paymentStatus = o.paymentStatus
      if (status === 'Cancelled') {
        if (confirmed) next = applyStock(next, o.items, +1)
        paymentStatus = o.paymentStatus === 'paid' ? 'refunded' : o.paymentStatus === 'cod' ? 'cancelled' : o.paymentStatus
      }
      if (status === 'Delivered' && o.paymentStatus === 'cod') paymentStatus = 'paid'
      return {
        ...next,
        orders: next.orders.map((x) =>
          x.id === orderId ? { ...x, status, paymentStatus, timeline: [...x.timeline, { status, at: new Date().toISOString() }] } : x,
        ),
      }
    })

  /** Courier details for an order. An empty tracking ID removes them. */
  const saveTracking = (orderId, { courier, id, url }) => {
    const link = url.trim()
    if (link && !/^https?:\/\//i.test(link)) return { ok: false, error: 'The tracking link must start with https://' }
    if (!id.trim() && (courier.trim() || link)) return { ok: false, error: 'Enter the tracking ID' }
    const tracking = id.trim() ? { courier: courier.trim(), id: id.trim(), url: link } : null
    updateDb((d) => ({ ...d, orders: d.orders.map((o) => (o.id === orderId ? { ...o, tracking } : o)) }))
    return { ok: true }
  }

  const addReview = (productId, rating, text) => {
    const u = dbRef.current.users.find((x) => x.id === sessionRef.current.userId)
    if (!u) return { ok: false, error: 'Please login to write a review' }
    updateDb((d) => {
      const reviews = [{ id: uid('r'), productId, userId: u.id, name: u.name, rating, text: text.trim(), at: new Date().toISOString() }, ...(d.reviews || [])]
      const mine = reviews.filter((r) => r.productId === productId)
      const avg = Math.round((mine.reduce((a, r) => a + r.rating, 0) / mine.length) * 10) / 10
      return { ...d, reviews, products: d.products.map((p) => (p.id === productId ? { ...p, rating: avg, reviewCount: mine.length } : p)) }
    })
    return { ok: true }
  }

  // ------------------------------------------------------------ admin
  const adminLogout = () => {
    const { adminToken } = sessionRef.current
    if (adminToken) api('logout', {}, adminToken)
    updateSession((s) => ({ ...s, admin: false, adminToken: null }))
  }

  const saveProduct = (p) => {
    const d = dbRef.current
    const sku = p.sku.trim().toUpperCase()
    if (d.products.some((x) => x.id !== p.id && x.sku.toUpperCase() === sku)) return { ok: false, error: 'SKU already used by another product' }
    const exists = p.id && d.products.some((x) => x.id === p.id)
    const product = { ...p, sku, id: p.id || uid('p'), createdAt: p.createdAt || new Date().toISOString() }
    updateDb((x) => ({ ...x, products: exists ? x.products.map((y) => (y.id === product.id ? product : y)) : [product, ...x.products] }))
    return { ok: true, product }
  }
  const deleteProduct = (id) => updateDb((d) => ({ ...d, products: d.products.filter((p) => p.id !== id) }))
  const toggleProduct = (id, field) =>
    updateDb((d) => ({ ...d, products: d.products.map((p) => (p.id === id ? { ...p, [field]: !p[field] } : p)) }))
  const setStock = (productId, key, qty) =>
    updateDb((d) => ({ ...d, products: d.products.map((p) => (p.id === productId ? { ...p, stock: { ...p.stock, [key]: Math.max(0, Number(qty) || 0) } } : p)) }))
  const importStock = (rows) => {
    let updated = 0
    const skipped = []
    updateDb((d) => {
      const products = d.products.map((p) => ({ ...p, stock: { ...p.stock } }))
      rows.forEach((r, i) => {
        const p = products.find((x) => x.sku.toUpperCase() === String(r.sku || '').toUpperCase())
        const qty = Number(r.quantity ?? r.qty ?? r.stock)
        if (!p || !p.sizes.includes(r.size) || !p.colors.some((c) => c.name.toLowerCase() === String(r.color || '').toLowerCase()) || !Number.isFinite(qty) || qty < 0) {
          skipped.push(i + 2)
          return
        }
        const color = p.colors.find((c) => c.name.toLowerCase() === r.color.toLowerCase()).name
        p.stock[stockKey(r.size, color)] = Math.round(qty)
        updated++
      })
      return { ...d, products }
    })
    return { updated, skipped }
  }

  const saveCategory = (c) => {
    const d = dbRef.current
    const slug = c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    if (d.categories.some((x) => x.id !== c.id && x.slug === slug)) return { ok: false, error: 'A category with this name already exists' }
    const exists = c.id && d.categories.some((x) => x.id === c.id)
    const cat = exists ? { ...c, slug } : { ...c, id: slug, slug, order: d.categories.length + 1 }
    updateDb((x) => ({ ...x, categories: exists ? x.categories.map((y) => (y.id === cat.id ? cat : y)) : [...x.categories, cat] }))
    return { ok: true }
  }
  const deleteCategory = (id) => {
    const used = dbRef.current.products.filter((p) => p.categoryId === id).length
    if (used) return { ok: false, error: `Move or delete the ${used} product(s) in this category first` }
    updateDb((d) => ({ ...d, categories: d.categories.filter((c) => c.id !== id), products: d.products.map((p) => ({ ...p, collections: (p.collections || []).filter((x) => x !== id) })) }))
    return { ok: true }
  }
  const moveCategory = (id, dir) =>
    updateDb((d) => {
      const list = [...d.categories].sort((a, b) => a.order - b.order)
      const i = list.findIndex((c) => c.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= list.length) return d
      ;[list[i], list[j]] = [list[j], list[i]]
      return { ...d, categories: list.map((c, k) => ({ ...c, order: k + 1 })) }
    })

  const saveCampaign = (c) => {
    const exists = c.id && dbRef.current.campaigns.some((x) => x.id === c.id)
    const cmp = { ...c, id: c.id || uid('cmp-') }
    updateDb((d) => {
      let list = exists ? d.campaigns.map((x) => (x.id === cmp.id ? cmp : x)) : [cmp, ...d.campaigns]
      if (cmp.active && d.settings.campaigns.singleActive) list = list.map((x) => (x.id === cmp.id ? x : { ...x, active: false }))
      // keep the active one first so it is the homepage hero
      list = [...list].sort((a, b) => Number(b.active) - Number(a.active))
      return { ...d, campaigns: list }
    })
    return { ok: true }
  }
  const deleteCampaign = (id) => updateDb((d) => ({ ...d, campaigns: d.campaigns.filter((c) => c.id !== id) }))

  const saveCoupon = (c) => {
    const code = c.code.trim().toUpperCase()
    if (dbRef.current.coupons.some((x) => x.id !== c.id && x.code === code)) return { ok: false, error: 'Coupon code already exists' }
    const exists = c.id && dbRef.current.coupons.some((x) => x.id === c.id)
    const cp = { used: 0, ...c, code, id: c.id || uid('c') }
    updateDb((d) => ({ ...d, coupons: exists ? d.coupons.map((x) => (x.id === cp.id ? cp : x)) : [cp, ...d.coupons] }))
    return { ok: true }
  }
  const deleteCoupon = (id) => updateDb((d) => ({ ...d, coupons: d.coupons.filter((c) => c.id !== id) }))

  const saveSettings = (section, values) =>
    updateDb((d) => ({ ...d, settings: { ...d.settings, [section]: { ...d.settings[section], ...values } } }))

  const markNotificationRead = (id) => updateDb((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }))
  const markAllNotificationsRead = () => updateDb((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }))
  const clearNotifications = () => updateDb((d) => ({ ...d, notifications: [] }))

  const clearAllData = () => {
    updateDb(() => ({ reviews: [], ...createSeed() }))
    updateSession((s) => ({ ...EMPTY_SESSION, admin: s.admin }))
  }

  const value = {
    db, session: { ...session, wishlist: user?.wishlist || [] }, user, isAdmin: session.admin, categories, activeCategories, visibleProducts, activeCampaign, cartLines, cartCount,
    addToCart, updateCartQty, removeFromCart, clearCart, toggleWishlist, addRecentSearch, clearRecentSearches,
    signIn, logout, updateProfile, changePassword, saveAddress, deleteAddress,
    findCoupon, createOrder, completePayment, failPayment, updateOrderStatus, saveTracking, addReview,
    adminLogout, saveProduct, deleteProduct, toggleProduct, setStock, importStock,
    saveCategory, deleteCategory, moveCategory, saveCampaign, deleteCampaign, saveCoupon, deleteCoupon,
    saveSettings, markNotificationRead, markAllNotificationsRead, clearNotifications, clearAllData,
  }
  return (
    <StoreCtx.Provider value={value}>
      <ArtStylesCtx.Provider value={db.settings.artStyles}>{children}</ArtStylesCtx.Provider>
    </StoreCtx.Provider>
  )
}

export const useStore = () => useContext(StoreCtx)
