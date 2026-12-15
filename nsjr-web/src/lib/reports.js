// Builds every admin report as { summary, sections, notes }, used by the screen, the PDF and the CSV.
import { salesOrders, inRange, productSales, orderProfit } from './analytics.js'
import { totalStock, stockStatus, effPrice, variantStock } from './pricing.js'
import { fmtDate, fmtDateTime, startOfDay } from './format.js'

export const REPORTS = {
  daily: 'Daily Sales Report', weekly: 'Weekly Sales Report', monthly: 'Monthly Sales Report', profit: 'Profit Report',
  product: 'Product Sales Report', stock: 'Stock Report', low: 'Low Stock Report', customer: 'Customer Report', order: 'Order Report',
}
export const DATED = ['daily', 'weekly', 'monthly', 'profit', 'product', 'customer', 'order']

const sum = (list, fn) => list.reduce((a, x) => a + (Number(fn(x)) || 0), 0)
const units = (o) => sum(o.items, (i) => i.qty)
const itemSales = (o) => sum(o.items, (i) => i.price * i.qty)
const mrpValue = (o) => sum(o.items, (i) => (i.mrp || i.price) * i.qty)
const cost = (o) => sum(o.items, (i) => (i.costPrice || 0) * i.qty)
const charges = (o) => (o.shipping || 0) + (o.codCharge || 0)
const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '—')
const payMethod = (o) => (o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online')
const PAY_STATUS = { paid: 'Paid', cod: 'To collect (COD)', unpaid: 'Unpaid', failed: 'Failed', refunded: 'Refunded' }
const payStatus = (o) => PAY_STATUS[o.paymentStatus] || o.paymentStatus
const itemText = (o) => o.items.map((i) => `${i.name} (${i.size}, ${i.color}) × ${i.qty}`).join('; ')

// Column helpers: text, number (right aligned) and money
const t = (label, key, wide) => ({ label, key, wide })
const n = (label, key) => ({ label, key, num: true })
const m = (label, key) => ({ label, key, num: true, money: true })

/** A table with a totals row for the columns named in `totalKeys`. */
const table = (title, columns, rows, totalKeys = [], empty = 'No data for this period.') => ({
  title, columns, rows, empty,
  totals: rows.length && totalKeys.length ? Object.fromEntries(totalKeys.map((k) => [k, sum(rows, (r) => r[k])])) : null,
})

function periodKey(date, type) {
  const d = new Date(date)
  if (type === 'monthly') return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  if (type === 'weekly') {
    const from = startOfDay(d)
    from.setDate(from.getDate() - ((from.getDay() + 6) % 7))
    const to = new Date(from)
    to.setDate(to.getDate() + 6)
    return `${fmtDate(from, { day: '2-digit', month: 'short' })} – ${fmtDate(to)}`
  }
  return fmtDate(d)
}

function byPeriod(orders, type) {
  const map = new Map()
  orders.forEach((o) => {
    const period = periodKey(o.createdAt, type)
    map.set(period, [...(map.get(period) || []), o])
  })
  return [...map].map(([period, list]) => {
    const revenue = sum(list, (o) => o.total)
    const profit = sum(list, orderProfit)
    const goods = sum(list, itemSales)
    const coupon = sum(list, (o) => o.couponOff)
    return { period, orders: list.length, items: sum(list, units), goods, coupon, charges: sum(list, charges), revenue, cost: sum(list, cost), profit, margin: pct(profit, goods - coupon) }
  })
}

function byVariant(orders) {
  const map = new Map()
  orders.forEach((o) => o.items.forEach((i) => {
    const key = `${i.productId}|${i.size}|${i.color}`
    const row = map.get(key) || { name: i.name, sku: i.sku, color: i.color, size: i.size, qty: 0, revenue: 0 }
    row.qty += i.qty
    row.revenue += i.price * i.qty
    map.set(key, row)
  }))
  return [...map.values()].sort((a, b) => b.qty - a.qty)
}

const orderRows = (orders) => orders.map((o) => ({
  date: fmtDate(o.createdAt), id: o.id, customer: o.customerName, phone: o.customerPhone || o.address?.phone || '', city: o.address?.city || '',
  items: itemText(o), qty: units(o), method: payMethod(o), payment: payStatus(o), status: o.status,
  tracking: o.tracking?.id ? `${o.tracking.courier} ${o.tracking.id}` : '', total: o.total,
}))

const costWarning = (orders) => {
  const missing = new Set(orders.flatMap((o) => o.items.filter((i) => !i.costPrice).map((i) => i.name)))
  return missing.size ? [`Profit is overstated: ${missing.size} product(s) sold have no cost price entered (${[...missing].slice(0, 5).join(', ')}).`] : []
}

const SALES_NOTE = 'Sales include paid and cash-on-delivery orders. Cancelled and unpaid orders are left out.'

function salesReport(type, orders) {
  const revenue = sum(orders, (o) => o.total)
  const profit = sum(orders, orderProfit)
  const mrp = sum(orders, mrpValue)
  const goods = sum(orders, itemSales)
  const coupon = sum(orders, (o) => o.couponOff)
  const methods = ['Online', 'Cash on delivery'].map((method) => {
    const list = orders.filter((o) => payMethod(o) === method)
    return { method, orders: list.length, received: sum(list.filter((o) => o.paymentStatus === 'paid'), (o) => o.total), pending: sum(list.filter((o) => o.paymentStatus === 'cod'), (o) => o.total), total: sum(list, (o) => o.total) }
  }).filter((r) => r.orders)

  return {
    summary: [
      ['Net revenue', revenue, true], ['Orders', orders.length], ['Items sold', sum(orders, units)],
      ['Average order value', orders.length ? Math.round(revenue / orders.length) : 0, true],
      ['Gross profit', profit, true], ['Total discounts', mrp - goods + coupon, true],
    ],
    sections: [
      {
        title: 'Revenue statement', columns: [t('Particulars', 'label'), m('Amount', 'amount')], empty: '', totals: { amount: revenue }, totalLabel: 'Net revenue',
        rows: [
          { label: 'Value at MRP', amount: mrp }, { label: 'Less: product discount', amount: goods - mrp }, { label: 'Less: coupon discount', amount: -coupon },
          { label: 'Add: shipping charges', amount: sum(orders, (o) => o.shipping) }, { label: 'Add: cash-on-delivery charges', amount: sum(orders, (o) => o.codCharge) },
        ],
      },
      table(`${{ daily: 'Day', weekly: 'Week', monthly: 'Month' }[type]}-wise sales`,
        [t('Period', 'period'), n('Orders', 'orders'), n('Items', 'items'), m('Item sales', 'goods'), m('Coupon', 'coupon'), m('Charges', 'charges'), m('Revenue', 'revenue')],
        byPeriod(orders, type), ['orders', 'items', 'goods', 'coupon', 'charges', 'revenue']),
      table('Payment summary', [t('Method', 'method'), n('Orders', 'orders'), m('Received', 'received'), m('To collect', 'pending'), m('Total', 'total')], methods, ['orders', 'received', 'pending', 'total']),
      table('Product-wise sales', [t('Product', 'name', true), t('SKU', 'sku'), n('Qty', 'qty'), m('Sales', 'revenue')], productSales(orders), ['qty', 'revenue']),
      table('Order details', [t('Date', 'date'), t('Order', 'id'), t('Customer', 'customer'), t('Items', 'items', true), t('Payment', 'payment'), t('Status', 'status'), m('Amount', 'total')], orderRows(orders), ['total']),
    ],
    notes: [SALES_NOTE, 'Net revenue = item sales − coupon discounts + shipping and COD charges.', 'Gross profit = item sales − cost of goods − coupon discounts.', ...costWarning(orders)],
  }
}

function profitReport(orders) {
  const goods = sum(orders, itemSales)
  const coupon = sum(orders, (o) => o.couponOff)
  const profit = sum(orders, orderProfit)
  return {
    summary: [['Item sales', goods, true], ['Cost of goods', sum(orders, cost), true], ['Coupon discounts', coupon, true], ['Gross profit', profit, true], ['Profit margin', pct(profit, goods - coupon)], ['Orders', orders.length]],
    sections: [
      table('Day-wise profit', [t('Date', 'period'), n('Orders', 'orders'), m('Item sales', 'goods'), m('Cost of goods', 'cost'), m('Coupon', 'coupon'), m('Profit', 'profit'), n('Margin', 'margin')], byPeriod(orders, 'daily'), ['orders', 'goods', 'cost', 'coupon', 'profit']),
      table('Product-wise profit (before coupons)', [t('Product', 'name', true), t('SKU', 'sku'), n('Qty', 'qty'), m('Sales', 'revenue'), m('Cost', 'cost'), m('Profit', 'profit'), n('Margin', 'margin')],
        productSales(orders).map((p) => ({ ...p, cost: p.revenue - p.profit, margin: pct(p.profit, p.revenue) })), ['qty', 'revenue', 'cost', 'profit']),
    ],
    notes: [SALES_NOTE, 'Shipping and COD charges are not counted in profit, and courier or packing costs are not recorded.', ...costWarning(orders)],
  }
}

function productReport(orders) {
  const products = productSales(orders)
  return {
    summary: [['Products sold', products.length], ['Items sold', sum(orders, units)], ['Item sales', sum(orders, itemSales), true], ['Best seller', [...products].sort((a, b) => b.qty - a.qty)[0]?.name || '—']],
    sections: [
      table('Product-wise sales', [t('Product', 'name', true), t('SKU', 'sku'), n('Qty', 'qty'), m('Sales', 'revenue'), m('Profit', 'profit')], products, ['qty', 'revenue', 'profit']),
      table('Sales by colour and size', [t('Product', 'name', true), t('SKU', 'sku'), t('Colour', 'color'), t('Size', 'size'), n('Qty', 'qty'), m('Sales', 'revenue')], byVariant(orders), ['qty', 'revenue']),
    ],
    notes: [SALES_NOTE, 'Product figures are before coupon discounts.', ...costWarning(orders)],
  }
}

function stockReport(type, db, categories) {
  const low = db.settings.inventory.lowStock
  const list = db.products.filter((p) => type === 'stock' || stockStatus(p, low) !== 'in')
  const rows = list.map((p) => {
    const count = totalStock(p)
    return {
      name: p.name, sku: p.sku, category: categories.find((c) => c.id === p.categoryId)?.name || '', material: p.fabric || '', units: count,
      price: effPrice(p), cost: count * (p.costPrice || 0), value: count * effPrice(p), status: { in: 'In stock', low: 'Low stock', out: 'Out of stock' }[stockStatus(p, low)],
    }
  })
  const variants = list.flatMap((p) => p.colors.map((c) => ({
    name: p.name, sku: p.sku, color: c.name,
    sizes: p.sizes.map((s) => `${s}: ${variantStock(p, s, c.name)}`).join(',  '),
    units: sum(p.sizes, (s) => variantStock(p, s, c.name)),
  })))
  return {
    summary: [['Products', rows.length], ['Units in stock', sum(rows, (r) => r.units)], ['Value at cost', sum(rows, (r) => r.cost), true], ['Value at selling price', sum(rows, (r) => r.value), true],
      ['Low stock', rows.filter((r) => r.status === 'Low stock').length], ['Out of stock', rows.filter((r) => r.status === 'Out of stock').length]],
    sections: [
      table('Stock by product', [t('Product', 'name', true), t('SKU', 'sku'), t('Category', 'category'), t('Material', 'material'), n('Units', 'units'), m('Price', 'price'), m('Cost value', 'cost'), m('Selling value', 'value'), t('Status', 'status')], rows, ['units', 'cost', 'value'], type === 'low' ? 'No products are low or out of stock.' : 'No products yet.'),
      table('Stock by colour and size', [t('Product', 'name'), t('SKU', 'sku'), t('Colour', 'color'), t('Size : units', 'sizes', true), n('Units', 'units')], variants, ['units'], 'Nothing to list.'),
    ],
    notes: [`A product is "low" when its total stock is ${low} units or fewer.`, ...(list.some((p) => !p.costPrice) ? ['Cost value leaves out products that have no cost price entered.'] : [])],
  }
}

function customerReport(db, orders) {
  const rows = db.users.map((u) => {
    const mine = orders.filter((o) => o.userId === u.id)
    return {
      name: u.name, phone: u.phone || mine[0]?.customerPhone || '', email: u.email, city: u.addresses?.[0]?.city || mine[0]?.address?.city || '',
      joined: u.createdAt ? fmtDate(u.createdAt) : '', orders: mine.length, items: sum(mine, units), spent: sum(mine, (o) => o.total),
      last: mine.length ? fmtDate(Math.max(...mine.map((o) => new Date(o.createdAt)))) : '—',
    }
  }).sort((a, b) => b.spent - a.spent)
  const buyers = rows.filter((r) => r.orders)
  return {
    summary: [['Registered customers', rows.length], ['Customers who bought', buyers.length], ['Repeat customers', buyers.filter((r) => r.orders > 1).length], ['Revenue', sum(rows, (r) => r.spent), true]],
    sections: [table('Customers', [t('Customer', 'name'), t('Phone', 'phone'), t('Email', 'email', true), t('City', 'city'), t('Joined', 'joined'), n('Orders', 'orders'), n('Items', 'items'), t('Last order', 'last'), m('Spent', 'spent')], rows, ['orders', 'items', 'spent'], 'No customers yet.')],
    notes: [SALES_NOTE, 'Orders, items and spend are for the selected dates. This report has personal details; share it with care.'],
  }
}

function orderReport(orders) {
  const live = orders.filter((o) => o.status !== 'Cancelled')
  const statuses = [...new Set(orders.map((o) => o.status))].map((status) => {
    const list = orders.filter((o) => o.status === status)
    return { status, orders: list.length, items: sum(list, units), total: sum(list, (o) => o.total) }
  })
  return {
    summary: [['All orders', orders.length], ['Cancelled', orders.length - live.length], ['Value (not cancelled)', sum(live, (o) => o.total), true], ['Unpaid', live.filter((o) => !['paid', 'cod'].includes(o.paymentStatus)).length]],
    sections: [
      { ...table('Orders by status', [t('Status', 'status'), n('Orders', 'orders'), n('Items', 'items'), m('Value', 'total')], statuses, ['orders', 'items', 'total']), totalLabel: 'Total (including cancelled)' },
      table('Order details', [t('Date', 'date'), t('Order', 'id'), t('Customer', 'customer'), t('Phone', 'phone'), t('City', 'city'), t('Items', 'items', true), t('Method', 'method'), t('Payment', 'payment'), t('Status', 'status'), t('Tracking', 'tracking'), m('Amount', 'total')], orderRows(orders)),
    ],
    notes: ['Every order placed in these dates is listed, including cancelled and unpaid ones.'],
  }
}

/** `from` and `to` are yyyy-mm-dd strings from the date inputs. */
export function buildReport(type, db, categories, from, to) {
  if (type === 'stock' || type === 'low') return stockReport(type, db, categories)
  const all = inRange(db.orders, new Date(from + 'T00:00:00'), new Date(to + 'T23:59:59.999'))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  if (type === 'order') return orderReport(all)
  const sales = salesOrders(all)
  if (type === 'profit') return profitReport(sales)
  if (type === 'product') return productReport(sales)
  if (type === 'customer') return customerReport(db, sales)
  return salesReport(type, sales)
}
