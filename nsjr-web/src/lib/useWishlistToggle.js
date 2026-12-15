import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../store/StoreContext.jsx'
import { useToast } from '../store/ToastContext.jsx'

/** Adds/removes a wishlist item; sends logged-out visitors to the login page first. */
export function useWishlistToggle() {
  const { user, toggleWishlist } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()
  const { pathname, search } = useLocation()
  return (id) => {
    if (!user) {
      toast('Please login to save items to your wishlist', 'info')
      nav(`/login?next=${encodeURIComponent(pathname + search)}`)
      return
    }
    toast(toggleWishlist(id) ? 'Added to wishlist' : 'Removed from wishlist', 'info')
  }
}
