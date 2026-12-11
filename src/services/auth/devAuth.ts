import type { Session } from '../../types'

const SESSION_KEY = 'the-base-dev-session'
const configuredEmail = import.meta.env.VITE_DEV_ADMIN_EMAIL as string | undefined
const configuredPassword = import.meta.env.VITE_DEV_ADMIN_PASSWORD as string | undefined

export const devAuth = {
  async signIn(identifier: string, password: string): Promise<Session> {
    await new Promise((resolve) => setTimeout(resolve, 350))
    if (!configuredEmail || !configuredPassword) throw new Error('Development credentials are not configured. Copy .env.example to .env.local.')
    if (identifier.trim().toLowerCase() !== configuredEmail.toLowerCase() || password !== configuredPassword) throw new Error('The email or password is not correct.')
    const session: Session = { email: configuredEmail, signedInAt: new Date().toISOString() }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
    return session
  },
  signOut() { sessionStorage.removeItem(SESSION_KEY) },
  getCurrentSession(): Session | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY)
      return raw ? JSON.parse(raw) as Session : null
    } catch {
      return null
    }
  },
}
