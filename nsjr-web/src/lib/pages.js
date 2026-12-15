// The help pages. The admin can replace any text in Admin → Help Pages; until then the
// shipping and returns pages are written from the current settings, so they stay correct.
export const PAGE_TITLES = {
  shipping: 'Shipping Policy',
  returns: 'Return & Refund Policy',
  terms: 'Terms & Conditions',
  privacy: 'Privacy Policy',
  contact: 'Contact Us',
}

export function defaultPageText(page, settings) {
  const s = settings.store
  const sh = settings.shipping
  const lines = {
    shipping: [
      `Orders above ₹${sh.freeAbove} ship free. Orders below that carry a flat ₹${sh.flatCharge} shipping charge.`,
      `Delivery time: ${sh.deliveryText}.`,
      'Your courier name and tracking ID appear in My Orders once your order is shipped.',
      sh.codEnabled ? 'Cash on Delivery is available on eligible orders.' : 'Cash on Delivery is currently unavailable.',
    ],
    returns: [
      `Products can be returned within ${sh.returnDays} days of delivery if unused, unwashed and with original tags.`,
      'Innerwear and items bought on clearance sale are not eligible for return for hygiene reasons.',
      'Refunds are processed to the original payment method within 5–7 working days after the return is received.',
      'Size exchanges are available subject to stock.',
    ],
    terms: [
      `By using this website you agree to the terms of ${s.name}.`,
      'Prices and availability may change without notice. Colours may vary slightly due to screen settings.',
      'Orders may be cancelled if payment fails or items become unavailable.',
    ],
    privacy: [
      'We collect only the information needed to process your orders: name, contact details and delivery address.',
      'Payment details are processed securely by our payment gateway; we never store your card or UPI details.',
      'We do not sell or share your personal information with third parties for marketing.',
    ],
    contact: ['We are happy to help with orders, sizes and delivery.'],
  }
  return (lines[page] || []).join('\n')
}

export const pageText = (page, settings) => settings.pages?.[page]?.trim() || defaultPageText(page, settings)
