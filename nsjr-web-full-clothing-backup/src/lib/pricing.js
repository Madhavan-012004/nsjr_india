export const effPrice = (p) =>
  p.offerPrice && Number(p.offerPrice) > 0 && Number(p.offerPrice) < Number(p.price)
    ? Number(p.offerPrice)
    : Number(p.price)

export const discountPct = (p) => {
  const e = effPrice(p)
  return p.mrp > e ? Math.round(((p.mrp - e) / p.mrp) * 100) : 0
}

export const profit = (p) => effPrice(p) - Number(p.costPrice || 0)

export const stockKey = (size, color) => `${size}|${color}`

export const variantStock = (p, size, color) => Number(p.stock?.[stockKey(size, color)] || 0)

export const totalStock = (p) =>
  Object.values(p.stock || {}).reduce((a, b) => a + Number(b || 0), 0)

export const sizeStock = (p, size) =>
  (p.colors || []).reduce((a, c) => a + variantStock(p, size, c.name), 0)

export const colorStock = (p, color) =>
  (p.sizes || []).reduce((a, s) => a + variantStock(p, s, color), 0)

export function stockStatus(p, lowStock = 5) {
  const t = totalStock(p)
  if (t <= 0) return 'out'
  if (t <= lowStock) return 'low'
  return 'in'
}

const inRange = (c, now = new Date()) =>
  (!c.startDate || new Date(c.startDate) <= now) &&
  (!c.endDate || new Date(c.endDate + 'T23:59:59') >= now)

export function couponCheck(coupon, subtotal) {
  if (!coupon) return { ok: false, error: 'Invalid coupon code' }
  if (!coupon.active) return { ok: false, error: 'This coupon is not active' }
  if (!inRange(coupon)) return { ok: false, error: 'This coupon has expired or is not yet valid' }
  if (coupon.usageLimit && coupon.used >= coupon.usageLimit)
    return { ok: false, error: 'This coupon has reached its usage limit' }
  if (coupon.minOrder && subtotal < coupon.minOrder)
    return { ok: false, error: `Add items worth ₹${coupon.minOrder - subtotal} more to use this coupon` }
  return { ok: true }
}

export function couponDiscount(coupon, subtotal) {
  if (coupon.type === 'percent') {
    const d = Math.round((subtotal * coupon.value) / 100)
    return coupon.maxDiscount ? Math.min(d, coupon.maxDiscount) : d
  }
  if (coupon.type === 'flat') return Math.min(coupon.value, subtotal)
  return 0
}

/** Computes all cart totals. lines: [{ product, qty, ... }] */
export function computeTotals(lines, coupon, settings, paymentMethod = 'online') {
  const mrpTotal = lines.reduce((a, l) => a + l.product.mrp * l.qty, 0)
  const subtotal = lines.reduce((a, l) => a + effPrice(l.product) * l.qty, 0)
  let couponOff = 0
  let freeShip = false
  let couponError = null
  if (coupon) {
    const chk = couponCheck(coupon, subtotal)
    if (chk.ok) {
      couponOff = couponDiscount(coupon, subtotal)
      freeShip = coupon.type === 'freeship'
    } else couponError = chk.error
  }
  const s = settings.shipping
  const shipping =
    lines.length === 0 || freeShip || subtotal >= Number(s.freeAbove || 0) ? 0 : Number(s.flatCharge || 0)
  const codCharge = paymentMethod === 'cod' ? Number(s.codCharge || 0) : 0
  const total = Math.max(0, subtotal - couponOff + shipping + codCharge)
  return {
    mrpTotal,
    subtotal,
    productSavings: mrpTotal - subtotal,
    couponOff,
    couponError,
    shipping,
    codCharge,
    total,
    freeShipGap: Math.max(0, Number(s.freeAbove || 0) - subtotal),
  }
}

export const isCampaignLive = (c, now = new Date()) => c.active && inRange(c, now)
