import { DEFAULT_SETTINGS, DEFAULT_CATEGORIES } from '../data/seed.js'

/**
 * Upgrades data saved by the first build (version 1): removes the built-in sample
 * records and keeps anything that was added or uploaded by hand.
 */
const SAMPLE_PRODUCT = /^p0(0[1-9]|1\d|2[0-4])$/
const SAMPLE_USERS = ['u-priya', 'u-karthik', 'u-divya']
const SAMPLE_CAMPAIGNS = ['cmp-xmas', 'cmp-pongal', 'cmp-diwali', 'cmp-ayudha']
const SAMPLE_COUPONS = ['c1', 'c2', 'c3', 'c4']
const SAMPLE_STORE = {
  phone: '+91 98765 43210', whatsapp: '+91 98765 43210', email: 'support@nsjrindia.com',
  address: 'No. 1, Main Road, Tiruppur, Tamil Nadu – 641601', hours: 'Mon – Sat, 10:00 AM – 7:00 PM',
}

export function migrateDb(saved) {
  return toEmerme(addGstAndArt(toGarmentsCatalogue(removeSamples(saved))))
}

function removeSamples(db) {
  if (db.version !== 1) return db
  const products = db.products.filter((p) => !SAMPLE_PRODUCT.test(p.id) || p.images?.length)
  const users = db.users.filter((u) => !SAMPLE_USERS.includes(u.id))
  const orders = db.orders.filter((o) => !SAMPLE_USERS.includes(o.userId))
  const reviews = (db.reviews || []).filter((r) => !SAMPLE_USERS.includes(r.userId) && products.some((p) => p.id === r.productId))
  const store = { ...db.settings.store }
  Object.entries(SAMPLE_STORE).forEach(([k, v]) => { if (store[k] === v) store[k] = '' })
  const kept = new Set([...products, ...users, ...orders].map((x) => x.id))
  return {
    ...db,
    version: 2,
    products: products.map((p) => {
      const mine = reviews.filter((r) => r.productId === p.id)
      return { ...p, reviewCount: mine.length, rating: mine.length ? mine.reduce((a, r) => a + r.rating, 0) / mine.length : 0 }
    }),
    users,
    orders,
    reviews,
    campaigns: db.campaigns.filter((c) => !SAMPLE_CAMPAIGNS.includes(c.id) || c.imageDesktop || c.imageMobile),
    coupons: db.coupons.filter((c) => !SAMPLE_COUPONS.includes(c.id)),
    notifications: db.notifications.filter((n) => !['n1', 'n2', 'n3'].includes(n.id) && (n.type === 'stock' ? false : kept.has(n.link?.split('/').pop()))),
    settings: { ...db.settings, store },
    counters: orders.length ? db.counters : { order: 1000, invoice: 0 },
  }
}

/**
 * Version 3: the shop sells only garments and innerwear. Replaces the built-in
 * clothing categories. Nothing is deleted: an old category that still has
 * products is kept, hidden, so it can be re-enabled in Admin → Categories.
 */
const OLD_DEFAULTS = ['men', 'women', 'kids', 'traditional', 'cotton', 'casual', 'innerwear', 'accessories']
const INNERWEAR_BY_GENDER = { Men: 'mens-innerwear', Women: 'womens-innerwear', Kids: 'kids-innerwear' }

function toGarmentsCatalogue(db) {
  if (db.version !== 2) return db
  const products = db.products.map((p) => {
    const moved = p.categoryId === 'innerwear' && INNERWEAR_BY_GENDER[p.gender]
    return moved ? { ...p, categoryId: moved } : p
  })
  const used = new Set(products.map((p) => p.categoryId))
  const added = db.categories.filter((c) => !OLD_DEFAULTS.includes(c.id) && !DEFAULT_CATEGORIES.some((d) => d.id === c.id))
  const hidden = db.categories.filter((c) => OLD_DEFAULTS.includes(c.id) && used.has(c.id)).map((c) => ({ ...c, active: false }))
  const categories = [...DEFAULT_CATEGORIES, ...added, ...hidden].map((c, i) => ({ ...c, order: i + 1 }))
  const { store } = db.settings
  const tagline = store.tagline === 'Clothing & Garments' ? DEFAULT_SETTINGS.store.tagline : store.tagline
  return { ...db, version: 3, products, categories, settings: { ...db.settings, store: { ...store, tagline } } }
}

/** Version 4: optional GST settings and per-design artwork settings. GST starts switched off. */
function addGstAndArt(db) {
  if (db.version !== 3) return db
  const { settings } = db
  const note = settings.invoice?.note === 'All prices are inclusive of GST. This is a computer-generated invoice.'
    ? DEFAULT_SETTINGS.invoice.note : settings.invoice?.note
  return {
    ...db,
    version: 4,
    settings: {
      ...settings,
      store: { state: DEFAULT_SETTINGS.store.state, ...settings.store },
      gst: settings.gst || DEFAULT_SETTINGS.gst,
      artStyles: settings.artStyles || {},
      invoice: { ...settings.invoice, note },
    },
  }
}

/**
 * Versions 5 and 6: the shop was renamed to EMERME. Only the old built-in names are replaced, so a
 * name typed by hand is kept. The admin password now lives in the server's .env, not in the browser.
 */
const OLD_NAMES = ['NSJR INDIA', 'EMERME INDIA']

function toEmerme(db) {
  if (db.version !== 4 && db.version !== 5) return db
  const { settings } = db
  const { name } = DEFAULT_SETTINGS.store
  const { passwordHash, ...admin } = settings.admin || {}
  return {
    ...db,
    version: 6,
    products: db.products.map((p) => (OLD_NAMES.includes(p.brand) ? { ...p, brand: name } : p)),
    settings: {
      ...settings,
      store: { ...settings.store, name: OLD_NAMES.includes(settings.store.name) ? name : settings.store.name },
      admin: { ...admin, email: DEFAULT_SETTINGS.admin.email },
    },
  }
}
