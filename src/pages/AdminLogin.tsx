import { FormEvent, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { Button, Logo } from '../components/ui'

export function AdminLogin() {
  const { signIn } = useApp()
  const navigate = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!identifier.trim() || !password) { setError('Enter your email or username and password.'); return }
    setLoading(true)
    try { await signIn(identifier, password); navigate('/admin/resources', { replace: true }) } catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to sign in.') } finally { setLoading(false) }
  }
  return <main className="auth-shell">
    <section className="auth-aside"><Logo /><div><span className="eyebrow">The Base / Private index</span><h1>Useful things,<br />kept close.</h1><p>A quiet administration space for maintaining the collection. This local login is for development only.</p></div><span className="auth-aside-note">Development adapter · Replace before deployment</span></section>
    <section className="auth-form-wrap"><form className="auth-form" onSubmit={submit}>
      <span className="eyebrow">Administrator access</span><h2>Sign in to The Base</h2><p>Manage resources, tags, and resource types from one practical workspace.</p>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <label className="field"><span className="field-label">Email or username</span><input className="input" type="text" value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" autoFocus /></label>
      <label className="field"><span className="field-label">Password</span><span className="password-wrap"><input className="input" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>
      <Button variant="primary" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</Button>
      <div className="auth-foot"><Link to="/" className="clear-link">← Public library</Link><span>Local development only</span></div>
    </form></section>
  </main>
}
