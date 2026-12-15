// Starting configuration only – no sample products, orders, customers, banners or coupons.
// Everything is entered from the Super Admin Panel.
import { hashPassword } from '../lib/hash.js'

export const DB_VERSION = 2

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
  Waist: ['28', '30', '32', '34', '36', '38'],
  Kids: ['1-2Y', '3-4Y', '5-6Y', '7-8Y', '9-10Y'],
  Free: ['Free Size'],
}

export const ATTRIBUTE_OPTIONS = {
  fabric: ['Cotton', 'Polyester', 'Silk', 'Linen', 'Denim', 'Rayon', 'Wool', 'Blended Fabric'],
  fit: ['Regular Fit', 'Slim Fit', 'Oversized', 'Loose Fit', 'Skinny Fit'],
  pattern: ['Solid', 'Printed', 'Striped', 'Checked', 'Floral', 'Embroidered', 'Self Design'],
  sleeve: ['Half Sleeve', 'Full Sleeve', 'Sleeveless', '3/4 Sleeve', 'Cap Sleeve'],
  neck: ['Round Neck', 'V Neck', 'Collar', 'Mandarin Collar', 'Boat Neck', 'Hooded'],
  occasion: ['Casual', 'Formal', 'Festive', 'Party', 'Wedding', 'Daily Wear', 'Sports'],
  gender: ['Men', 'Women', 'Kids', 'Unisex'],
}

export const ART_TYPES = ['tshirt', 'shirt', 'kurti', 'saree', 'pants', 'shorts', 'frock', 'veshti', 'hoodie', 'vest', 'dupatta', 'cap']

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

const categories = [
  { id: 'men', name: "Men's Wear", art: 'shirt', tint: '#dbeafe', subcategories: ['Shirts', 'T-Shirts', 'Jeans', 'Trousers', 'Hoodies', 'Shorts'] },
  { id: 'women', name: "Women's Wear", art: 'kurti', tint: '#fce7f3', subcategories: ['Kurtis', 'Sarees', 'Tops', 'Leggings', 'Dresses'] },
  { id: 'kids', name: 'Kids Wear', art: 'frock', tint: '#fef9c3', subcategories: ['Frocks', 'T-Shirts', 'Shorts', 'Ethnic Sets'] },
  { id: 'traditional', name: 'Traditional Wear', art: 'saree', tint: '#ffe4e6', subcategories: ['Sarees', 'Veshti', 'Kurta Sets'] },
  { id: 'cotton', name: 'Cotton Wear', art: 'tshirt', tint: '#dcfce7', subcategories: [] },
  { id: 'casual', name: 'Casual Wear', art: 'hoodie', tint: '#e0e7ff', subcategories: [] },
  { id: 'innerwear', name: 'Innerwear', art: 'vest', tint: '#f1f5f9', subcategories: ['Vests', 'Camisoles'] },
  { id: 'accessories', name: 'Accessories', art: 'cap', tint: '#ffedd5', subcategories: ['Caps', 'Dupattas'] },
].map((c, i) => ({ ...c, slug: c.id, order: i + 1, active: true }))

export const DEFAULT_SETTINGS = {
  store: {
    name: 'NSJR INDIA',
    tagline: 'Clothing & Garments',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    hours: '',
    gstin: '',
    instagram: '',
    facebook: '',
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
  invoice: { prefix: 'INV', note: 'All prices are inclusive of GST. This is a computer-generated invoice.' },
  admin: { name: 'Super Admin', email: 'admin.nsjr@gmail.com', passwordHash: hashPassword('admin123') },
}

export function createSeed() {
  return {
    version: DB_VERSION,
    categories: JSON.parse(JSON.stringify(categories)),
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
