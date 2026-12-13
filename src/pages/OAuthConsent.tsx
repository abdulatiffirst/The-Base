import { FormEvent, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { Button, Logo } from '../components/ui'
import { supabase } from '../services/supabase/client'

interface Details { client?: { name?: string }; scope?: string; redirect_url?: string }

// Route: /oauth/consent?authorization_id=... (Supabase Auth redirects here when Claude or Gemini connects)
export function OAuthConsent() {
  const { session, authLoading, signIn } = useApp()
  const [params] = useSearchParams()
  const authorizationId = params.get('authorization_id')
  const [details, setDetails] = useState<Details | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    if (!session || !authorizationId || !supabase) return
    supabase.auth.oauth.getAuthorizationDetails(authorizationId).then(({ data, error: err }) => {
      if (err || !data) { setError(err?.message ?? 'Invalid authorization request.'); return }
      // Supabase redirects straight back if this client was already approved
      if ('redirect_url' in data && data.redirect_url) { window.location.href = data.redirect_url as string; return }
      setDetails(data as Details)
    })
  }, [session, authorizationId])

  const login = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setBusy(true)
    try { await signIn(email, password) } catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to sign in.') } finally { setBusy(false) }
  }
  const decide = async (approve: boolean) => {
    if (!supabase || !authorizationId) return
    setBusy(true); setError('')
    const { data, error: err } = approve ? await supabase.auth.oauth.approveAuthorization(authorizationId) : await supabase.auth.oauth.denyAuthorization(authorizationId)
    if (err || !data?.redirect_url) { setError(err?.message ?? 'No redirect was returned.'); setBusy(false); return }
    window.location.href = data.redirect_url
  }

  if (authLoading) return null
  return <main className="auth-shell"><section className="auth-form-wrap"><div className="auth-form">
    <Logo />
    {!authorizationId || !supabase ? <p role="alert">This page is opened by Claude or Gemini during connection. Missing authorization request.</p>
      : !session ? <form onSubmit={login} className="auth-form">
        <h2>Sign in to connect</h2><p>Sign in as the administrator to continue.</p>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <label className="field"><span className="field-label">Email</span><input className="input" type="text" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></label>
        <label className="field"><span className="field-label">Password</span><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
        <Button variant="primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      : <>
        <h2>Authorize {details?.client?.name ?? 'this app'}?</h2>
        <p>This app will be able to add, edit and delete resources, tags and types in The Base as {session.email}. Only approve apps you started connecting yourself.</p>
        {details?.scope && <p>Requested access: {details.scope}</p>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" onClick={() => decide(true)} disabled={busy || !details}>Approve</Button>
          <Button onClick={() => decide(false)} disabled={busy || !details}>Deny</Button>
        </div>
      </>}
  </div></section></main>
}
