import { startOfDay } from './format.js'

/** Orders that count as sales: confirmed (paid or COD) and not cancelled. */
export const salesOrders = (orders) =>
  orders.filter((o) => o.status !== 'Cancelled' && ['paid', 'cod'].includes(o.paymentStatus))

export const orderProfit = (o) =>
  o.items.reduce((a, it) => a + (it.price - (it.costPrice || 0)) * it.qty, 0) - (o.couponOff || 0)

export function sum(orders, fn = (o) => o.total) {
  return orders.reduce((a, o) => a + fn(o), 0)
}

export function inRange(orders, from, to = new Date()) {
  return orders.filter((o) => {
    const d = new Date(o.createdAt)
    return d >= from && d <= to
  })
}

export function byDay(orders, days = 14) {
  const out = []
  const today = startOfDay()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const next = new Date(d)
    next.setDate(next.getDate() + 1)
    const list = orders.filter((o) => { const t = new Date(o.createdAt); return t >= d && t < next })
    out.push({ date: d, label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), orders: list.length, revenue: sum(list), profit: sum(list, orderProfit) })
  }
  return out
}

export function groupPeriods(orders, period) {
  const key = (d) => {
    const x = new Date(d)
    if (period === 'monthly') return x.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    if (period === 'weekly') {
      const s = startOfDay(x)
      s.setDate(s.getDate() - ((s.getDay() + 6) % 7))
      return 'Week of ' + s.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    }
    return x.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }
  const map = new Map()
  ;[...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).forEach((o) => {
    const k = key(o.createdAt)
    const g = map.get(k) || { period: k, orders: 0, items: 0, revenue: 0, profit: 0, discount: 0 }
    g.orders++
    g.items += o.items.reduce((a, i) => a + i.qty, 0)
    g.revenue += o.total
    g.profit += orderProfit(o)
    g.discount += o.couponOff || 0
    map.set(k, g)
  })
  return [...map.values()]
}

export function productSales(orders) {
  const map = new Map()
  orders.forEach((o) => o.items.forEach((it) => {
    const g = map.get(it.productId) || { productId: it.productId, name: it.name, sku: it.sku, qty: 0, revenue: 0, profit: 0 }
    g.qty += it.qty
    g.revenue += it.price * it.qty
    g.profit += (it.price - (it.costPrice || 0)) * it.qty
    map.set(it.productId, g)
  }))
  return [...map.values()].sort((a, b) => b.revenue - a.revenue)
}
