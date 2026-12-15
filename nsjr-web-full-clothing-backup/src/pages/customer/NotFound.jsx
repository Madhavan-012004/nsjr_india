import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState, Button } from '../../components/ui.jsx'

export default function NotFound() {
  return <EmptyState icon={Compass} title="Page not found" text="The page you're looking for doesn't exist." action={<Button as={Link} to="/">Go to Home</Button>} />
}
