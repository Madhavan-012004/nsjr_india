// Starting configuration only – no sample products, orders, customers, banners or coupons.
// Everything is entered from the Super Admin Panel.
import { hashPassword } from '../lib/hash.js'

export const DB_VERSION = 4

export const COLOR_PALETTE = [
  { name: 'Black', hex: '#1f2937' },
  { name: 'White', hex: '#f8fafc' },
  { name: 'Red', hex: '#dc2626' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Navy Blue', hex: '#1e3a8a' },
  { name: 'Sky Blue', hex: '#7dd3fc' },
  { name: 'Green', hex: '#16a34a' },
  { name: 'Olive', hex: '#4d7c0f' },
  { name: 'Teal', hex: '#0f766e' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Mustard', hex: '#ca8a04' },
  { name: 'Purple', hex: '#7c3aed' },
  { name: 'Lavender', hex: '#c4b5fd' },
  { name: 'Pink', hex: '#ec4899' },
  { name: 'Brown', hex: '#92400e' },
  { name: 'Grey', hex: '#6b7280' },
  { name: 'Beige', hex: '#d6c4a1' },
  { name: 'Cream', hex: '#f5ecd7' },
  { name: 'Maroon', hex: '#7f1d1d' },
  { name: 'Orange', hex: '#ea580c' },
]
const C = Object.fromEntries(COLOR_PALETTE.map((c) => [c.name, c]))

export const SIZE_SETS = {
  Adult: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
  'Innerwear (cm)': ['75', '80', '85', '90', '95', '100', '105', '110'],
  Bra: ['30B', '32B', '34B', '36B', '38B', '40B', '32C', '34C', '36C', '38C'],
  Kids: ['1-2Y', '3-4Y', '5-6Y', '7-8Y', '9-10Y', '11-12Y'],
  Free: ['Free Size'],
}

export const ATTRIBUTE_OPTIONS = {
  fabric: ['Cotton', 'Cotton Lycra', 'Modal', 'Viscose', 'Bamboo', 'Linen', 'Silk', 'Wool', 'Polyester', 'Nylon', 'Lace', 'Blended Fabric'],
  fit: ['Regular Fit', 'Slim Fit', 'Loose Fit', 'Oversized'],
  pattern: ['Solid', 'Printed', 'Striped', 'Checked', 'Floral', 'Self Design'],
  sleeve: ['Half Sleeve', 'Full Sleeve', 'Sleeveless', '3/4 Sleeve', 'Cap Sleeve'],
  neck: ['Round Neck', 'V Neck', 'Collar', 'Scoop Neck', 'Square Neck'],
  occasion: ['Daily Wear', 'Casual', 'Sports', 'Sleep & Lounge'],
  gender: ['Men', 'Women', 'Kids', 'Unisex'],
}

export const ART_TYPES = ['vest', 'briefs', 'trunks', 'bra', 'tshirt', 'shorts', 'pants', 'frock']

export const FESTIVAL_THEMES = [
  { id: 'diwali', name: 'Diwali' },
  { id: 'pongal', name: 'Pongal' },
  { id: 'tamilnewyear', name: 'Tamil New Year' },
  { id: 'ayudha', name: 'Aayudha Pooja' },
  { id: 'christmas', name: 'Christmas' },
  { id: 'newyear', name: 'New Year' },
  { id: 'independence', name: 'Independence Day' },
  { id: 'republic', name: 'Republic Day' },
  { id: 'summer', name: 'Summer Sale' },
  { id: 'eos', name: 'End of Season Sale' },
  { id: 'generic', name: 'General Promotion' },
]

export const DEFAULT_CATEGORIES = [
  { id: 'mens-innerwear', name: "Men's Innerwear", art: 'vest', tint: '#dbeafe', subcategories: ['Vests', 'Briefs', 'Trunks', 'Boxers'] },
  { id: 'womens-innerwear', name: "Women's Innerwear", art: 'bra', tint: '#fce7f3', subcategories: ['Bras', 'Panties', 'Camisoles', 'Slips'] },
  { id: 'kids-innerwear', name: "Kids' Innerwear", art: 'briefs', tint: '#fef9c3', subcategories: ['Vests', 'Briefs', 'Bloomers', 'Slips'] },
  { id: 'mens-garments', name: "Men's Garments", art: 'tshirt', tint: '#e0e7ff', subcategories: ['T-Shirts', 'Shorts', 'Track Pants', 'Lounge Pants'] },
  { id: 'womens-garments', name: "Women's Garments", art: 'pants', tint: '#ffe4e6', subcategories: ['T-Shirts', 'Leggings', 'Nightwear', 'Track Pants'] },
  { id: 'kids-garments', name: "Kids' Garments", art: 'shorts', tint: '#dcfce7', subcategories: ['T-Shirts', 'Shorts', 'Frocks', 'Pyjama Sets'] },
].map((c, i) => ({ ...c, slug: c.id, order: i + 1, active: true }))

export const DEFAULT_SETTINGS = {
  store: {
    name: 'NSJR INDIA',
    tagline: 'Garments & Innerwear',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    hours: '',
    gstin: '',
    state: 'Tamil Nadu',
    instagram: '',
    facebook: '',
  },
  // Text on the home banner, edited in Admin → Offers & Banners → Home Banner Text
  hero: {
    eyebrow: 'Made in Tamil Nadu',
    line1: 'Comfort',
    line2: 'you wear',
    highlight: 'every day',
    subtitle: 'Soft, breathable garments and innerwear for men, women and kids.',
    button: 'Explore the collection',
  },
  shipping: {
    freeAbove: 999,
    flatCharge: 60,
    codEnabled: true,
    codCharge: 0,
    deliveryText: 'Tamil Nadu: 2–3 days · Rest of India: 5–7 days',
    returnDays: 7,
  },
  inventory: { lowStock: 5, outOfStock: 'show', maxImages: 8 },
  campaigns: { singleActive: true },
  payment: { gateway: 'Razorpay', mode: 'test', keyId: '' },
  // GST is optional. When `enabled` is false the shop works as a plain shop with no tax anywhere.
  // priceMode: are the prices typed in Admin → Products "inclusive" of GST or "exclusive" (GST added on top)?
  gst: { enabled: false, rate: 5, priceMode: 'inclusive', billFormat: 'inclusive', showHsn: false },
  // Custom product artwork per design (vest, briefs, bra...) – see Admin → Image Customizer
  artStyles: {},
  invoice: { prefix: 'INV', note: 'This is a computer-generated invoice.' },
  admin: { name: 'Super Admin', email: 'admin.nsjr@gmail.com', passwordHash: hashPassword('admin123') },
}

export function createSeed() {
  return {
    version: DB_VERSION,
    categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
    products: [],
    campaigns: [],
    coupons: [],
    users: [],
    orders: [],
    reviews: [],
    notifications: [],
    settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
    counters: { order: 1000, invoice: 0 },
  }
}
