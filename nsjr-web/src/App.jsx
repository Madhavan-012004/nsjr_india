import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import CustomerLayout from './layouts/CustomerLayout.jsx'
import Home from './pages/customer/Home.jsx'
import { useStore } from './store/StoreContext.jsx'
import { Spinner } from './components/ui.jsx'

// Customer pages (code-split so the first load stays small on mobile data)
const Login = lazy(() => import('./pages/customer/Login.jsx'))
const Search = lazy(() => import('./pages/customer/Search.jsx'))
const Categories = lazy(() => import('./pages/customer/Categories.jsx'))
const Shop = lazy(() => import('./pages/customer/Shop.jsx'))
const ProductDetails = lazy(() => import('./pages/customer/ProductDetails.jsx'))
const Cart = lazy(() => import('./pages/customer/Cart.jsx'))
const Checkout = lazy(() => import('./pages/customer/Checkout.jsx'))
const Payment = lazy(() => import('./pages/customer/Payment.jsx'))
const PaymentResult = lazy(() => import('./pages/customer/PaymentResult.jsx'))
const Orders = lazy(() => import('./pages/customer/Orders.jsx'))
const OrderDetails = lazy(() => import('./pages/customer/OrderDetails.jsx'))
const InvoicePage = lazy(() => import('./pages/customer/InvoicePage.jsx'))
const Account = lazy(() => import('./pages/customer/Account.jsx'))
const PersonalDetails = lazy(() => import('./pages/customer/PersonalDetails.jsx'))
const Addresses = lazy(() => import('./pages/customer/Addresses.jsx'))
const Wishlist = lazy(() => import('./pages/customer/Wishlist.jsx'))
const InfoPage = lazy(() => import('./pages/customer/InfoPage.jsx'))
const NotFound = lazy(() => import('./pages/customer/NotFound.jsx'))

// Super Admin (separate bundle – customers never download it)
const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'))
const AdminProducts = lazy(() => import('./pages/admin/Products.jsx'))
const ProductForm = lazy(() => import('./pages/admin/ProductForm.jsx'))
const AdminCategories = lazy(() => import('./pages/admin/Categories.jsx'))
const Inventory = lazy(() => import('./pages/admin/Inventory.jsx'))
const AdminOrders = lazy(() => import('./pages/admin/Orders.jsx'))
const AdminOrderDetail = lazy(() => import('./pages/admin/OrderDetail.jsx'))
const Customers = lazy(() => import('./pages/admin/Customers.jsx'))
const CustomerDetail = lazy(() => import('./pages/admin/CustomerDetail.jsx'))
const Offers = lazy(() => import('./pages/admin/Offers.jsx'))
const Analytics = lazy(() => import('./pages/admin/Analytics.jsx'))
const Reports = lazy(() => import('./pages/admin/Reports.jsx'))
const Invoices = lazy(() => import('./pages/admin/Invoices.jsx'))
const Notifications = lazy(() => import('./pages/admin/Notifications.jsx'))
const HelpPages = lazy(() => import('./pages/admin/HelpPages.jsx'))
const Settings = lazy(() => import('./pages/admin/Settings.jsx'))
const ImageCustomizer = lazy(() => import('./pages/admin/ImageCustomizer.jsx'))

function RequireUser({ children }) {
  const { user } = useStore()
  const loc = useLocation()
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />
  return children
}
function RequireAdmin({ children }) {
  const { isAdmin, user } = useStore()
  // One login page for everyone. A signed-in customer goes home instead (login would bounce them back).
  if (!isAdmin) return <Navigate to={user ? '/' : '/login'} replace />
  return children
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

const Loader = () => (
  <div className="flex min-h-[50vh] items-center justify-center text-brand-500"><Spinner className="h-8 w-8" /></div>
)

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route index element={<Home />} />
            <Route path="login" element={<Login />} />
            <Route path="signup" element={<Login mode="signup" />} />
            <Route path="search" element={<Search />} />
            <Route path="categories" element={<Categories />} />
            <Route path="shop/:slug" element={<Shop />} />
            <Route path="product/:id" element={<ProductDetails />} />
            <Route path="cart" element={<Cart />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="checkout" element={<RequireUser><Checkout /></RequireUser>} />
            <Route path="payment/:orderId" element={<RequireUser><Payment /></RequireUser>} />
            <Route path="order-success/:orderId" element={<RequireUser><PaymentResult success /></RequireUser>} />
            <Route path="payment-failed/:orderId" element={<RequireUser><PaymentResult /></RequireUser>} />
            <Route path="orders" element={<RequireUser><Orders /></RequireUser>} />
            <Route path="orders/:id" element={<RequireUser><OrderDetails /></RequireUser>} />
            <Route path="orders/:id/invoice" element={<RequireUser><InvoicePage /></RequireUser>} />
            <Route path="account" element={<Account />} />
            <Route path="account/details" element={<RequireUser><PersonalDetails /></RequireUser>} />
            <Route path="account/addresses" element={<RequireUser><Addresses /></RequireUser>} />
            <Route path="info/:page" element={<InfoPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="admin/login" element={<Navigate to="/login" replace />} />
          <Route path="admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id" element={<ProductForm />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="customize-images" element={<ImageCustomizer />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="orders/:id" element={<AdminOrderDetail />} />
            <Route path="customers" element={<Customers />} />
            <Route path="customers/:id" element={<CustomerDetail />} />
            <Route path="offers" element={<Offers />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="reports" element={<Reports />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="invoices/:id" element={<Invoices />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="pages" element={<HelpPages />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}
