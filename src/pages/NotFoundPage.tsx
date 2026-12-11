import { Link } from 'react-router-dom'
import { Logo } from '../components/ui'

export function NotFoundPage() {
  return <main className="not-found"><div className="not-found-inner"><Logo /><span className="eyebrow">404 / Not found</span><h1>Out of index.</h1><p>The page you’re looking for does not belong to this collection.</p><Link className="button button-primary" to="/">Back to the library</Link></div></main>
}
