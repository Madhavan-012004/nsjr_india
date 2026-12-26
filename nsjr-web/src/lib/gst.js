// GST reference data and checks used by Settings and the invoice.

/** Indian states and union territories with their GST state codes (the first two digits of a GSTIN). */
export const INDIAN_STATES = [
  ['Andaman and Nicobar Islands', '35'], ['Andhra Pradesh', '37'], ['Arunachal Pradesh', '12'], ['Assam', '18'], ['Bihar', '10'], ['Chandigarh', '04'],
  ['Chhattisgarh', '22'], ['Dadra and Nagar Haveli and Daman and Diu', '26'], ['Delhi', '07'], ['Goa', '30'], ['Gujarat', '24'], ['Haryana', '06'],
  ['Himachal Pradesh', '02'], ['Jammu and Kashmir', '01'], ['Jharkhand', '20'], ['Karnataka', '29'], ['Kerala', '32'], ['Ladakh', '38'], ['Lakshadweep', '31'],
  ['Madhya Pradesh', '23'], ['Maharashtra', '27'], ['Manipur', '14'], ['Meghalaya', '17'], ['Mizoram', '15'], ['Nagaland', '13'], ['Odisha', '21'],
  ['Puducherry', '34'], ['Punjab', '03'], ['Rajasthan', '08'], ['Sikkim', '11'], ['Tamil Nadu', '33'], ['Telangana', '36'], ['Tripura', '16'],
  ['Uttar Pradesh', '09'], ['Uttarakhand', '05'], ['West Bengal', '19'],
]

/** The usual GST slabs for garments. */
export const RATE_SLABS = [0, 5, 12, 18]

export const stateCode = (name) => INDIAN_STATES.find(([n]) => n.toLowerCase() === String(name || '').trim().toLowerCase())?.[1] || ''

const GSTIN = /^[0-3]\d[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

/** A message if the GSTIN looks wrong or does not match the state, otherwise ''. Empty is allowed (checked elsewhere). */
export function gstinProblem(gstin, state) {
  const g = String(gstin || '').trim().toUpperCase()
  if (!g) return ''
  if (g.length !== 15) return 'A GSTIN has 15 characters.'
  if (!GSTIN.test(g)) return 'This does not look like a valid GSTIN (for example 33ABCDE1234F1Z5).'
  const code = stateCode(state)
  if (code && g.slice(0, 2) !== code) return `The first two digits (${g.slice(0, 2)}) don't match ${state} (${code}).`
  return ''
}

/** Rate split used on bills: CGST and SGST each take half within the state; IGST takes the whole rate between states. */
export const halfRate = (rate) => Math.round((Number(rate) / 2) * 1000) / 1000

/** The split of `amount` at `rate` for a price that is inclusive or exclusive of GST. */
export function taxSplit(amount, rate, mode) {
  const a = Number(amount) || 0
  const r = Number(rate) || 0
  const taxable = mode === 'inclusive' ? (a * 100) / (100 + r) : a
  const tax = taxable * (r / 100)
  const rd = (n) => Math.round((n + Number.EPSILON) * 100) / 100
  return { taxable: rd(taxable), tax: rd(tax), half: rd(tax / 2), total: rd(taxable + tax) }
}
