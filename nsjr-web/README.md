# EMERME INDIA – E-Commerce Web App (local build)

This is the mobile-first, responsive shopping website and Super Admin panel for **EMERME INDIA – Garments & Innerwear**. It is built with **React 19 + Vite + Tailwind CSS 4**.

The app runs entirely in the browser for now. Data is stored in `localStorage`, and the payment step runs in **test mode**. Deployment, a real backend and the Razorpay integration come next.

## Run locally

```bash
cd nsjr-web
npm install
npm run dev
```

This starts the website (http://localhost:4000) and the auth server (127.0.0.1:8787).

## Sign-in setup

Copy `.env.example` to `.env`, fill it in, and restart `npm run dev`.

**Email OTP** (signup and forgot password)
- Until SMTP is filled in, codes are **printed in the terminal** instead of being emailed.
- For Gmail or Google Workspace: turn on 2-Step Verification, create an *App password*, then set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER` and `SMTP_PASS`.

**Google sign-in**
1. In Google Cloud Console, configure the OAuth consent screen. Choose *External* so any customer can sign in.
2. Create an *OAuth client ID* of type *Web application*.
3. Add the Authorised JavaScript origins `http://localhost` and `http://localhost:4000`.
4. Put the Client ID in `GOOGLE_CLIENT_ID`. No client secret is needed.

Google sign-in works on `localhost`, not on a LAN IP address such as `http://192.168.x.x`.

Set `GOOGLE_WORKSPACE_DOMAIN` only if you want to restrict sign-in to one company domain.

## Admin login (local)

The admin ID is `admin.emerme@gmail.com` (set in `src/data/admin.js`). Put its password in `.env`, then restart the server:

```
ADMIN_PASSWORD="your password"
```

Sign in on the normal Login page (`/login`) with that ID and password, or with Google using the same address. The password is never stored in the code, and cannot be reset or changed from the site.

## Adding your data

The store starts empty, apart from the category list. In the admin panel:
1. **Settings:** business contact details, shipping and inventory rules.
2. **Categories:** edit, reorder or remove.
3. **Products:** add products with photos, sizes, colours, prices and stock.
4. **Offers & Banners:** festival campaigns and coupons.

Login accounts are saved in `server/data/users.json` with hashed passwords. Everything else is still stored in the browser.

## What's included

**Customer site** (mobile-first, with a bottom tab bar on phones and a top navigation bar on desktop)
- **Home:** festival hero banner (changes automatically with the active campaign), categories, offers strip, featured products, offers & deals, new arrivals, trust badges.
- **Browsing and search:**
  - Categories page.
  - Category listing with subcategory chips, sorting, and filters for size, colour, price, fabric and in-stock (a bottom sheet on mobile, a sidebar on desktop).
  - Live search with recent and popular searches.
- **Product details:**
  - Swipeable gallery, colour swatches that recolour the illustration, size buttons with per-variant stock, size chart.
  - PIN-code delivery check, details accordion, reviews.
  - Sticky Add to Cart / Buy Now bar.
- **Cart:** quantity limits based on live stock, move to wishlist, free-shipping progress bar.
- **Checkout:** address book, coupon codes, online payment or COD.
- **Payment and orders:**
  - Payment page (test mode), with success and failed/retry screens.
  - My Orders with a tracking timeline, cancellation and a printable invoice (PDF).
- **Profile:** personal details, password change, saved addresses, wishlist, logout.

**Super Admin panel** (`/admin`, responsive, with a drawer menu on mobile)
- **Dashboard:** overview cards, 14-day sales chart, recent orders, stock alerts, quick actions.
- **Products:** add, edit and delete products, with images (auto-compressed), sizes, colours (including custom ones), a stock grid by size + colour, cost / MRP / selling / offer price with automatic discount % and profit, and featured / active toggles.
- **Categories:** add, edit, reorder, show/hide, subcategories.
- **Inventory:** low and out-of-stock views, inline stock editing, CSV import, export and template.
- **Orders:** status tabs, a status workflow (Pending → Processing → Shipped → Delivered), cancellation (which restores stock), and WhatsApp to the customer.
- **Customers:** list, details, purchase history, CSV export.
- **Offers & Banners:** festival campaigns with built-in festive artwork (Diwali, Pongal, Aayudha Pooja, Christmas, New Year, Independence/Republic Day, Summer, End of Season) or uploaded desktop and mobile images. Each campaign has start/end dates, an option for only one active at a time, and a live preview. Coupons support percentage, flat amount or free shipping, with minimum order, usage limits and dates.
- **Analytics:** revenue, profit, best sellers, sales by category, stock health, customers and payment mix.
- **Reports:** daily, weekly and monthly sales, profit, product sales, stock, low stock, customers and orders, each exportable to Excel (CSV) or PDF (print).
- **Invoices, notifications and settings:** company, shipping, COD, inventory rules, payment (public Key ID only), invoice, password, data backup/reset.

## Performance
- Every page except Home is code-split. The admin panel is a separate bundle that customers never download.
- The first load is about 112 KB gzipped of JS. Product images are resized in the browser before saving and lazy-loaded.
- UI updates happen instantly (cart, wishlist, stock, status). Multiple browser tabs stay in sync, so you can open the admin panel in one tab and the shop in another.

## Project structure

```
src/
  data/seed.js            default garment & innerwear categories, sizes and settings
  store/StoreContext.jsx  all data + actions (swap for API calls at deployment)
  lib/                    pricing, analytics, csv, image compression, formatting
  components/             UI kit, product art, festival banners, invoice, cards
  layouts/                CustomerLayout (mobile tabs / desktop header), AdminLayout
  pages/customer/         shopping pages
  pages/admin/            Super Admin pages
```

## Before going live (next phase)
1. **Backend and database:** move `StoreContext` actions (products, orders, stock) to API calls, and move the admin login to the server.
2. **Razorpay:** create orders on the server, open Razorpay Checkout on the Payment page, and verify the payment signature on the server. The **Key Secret stays on the server only**.
3. **Images:** upload to cloud storage or a CDN instead of `localStorage`.
4. **Business details:** replace the placeholders in Settings and the policy pages with the client's answers from the requirement form.
5. **Notifications:** add order confirmation and shipping notifications.
6. **Deployment:** domain, HTTPS and hosting.
