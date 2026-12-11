import { devAuth } from './devAuth'
import { isSupabaseConfigured, supabase } from '../supabase/client'
import type { Session } from '../../types'

const mapSession = (email?: string | null, signedInAt = new Date().toISOString()): Session | null => email ? { email, signedInAt } : null

export const authProvider = {
  mode: isSupabaseConfigured ? 'supabase' as const : 'local' as const,
  async getCurrentSession(): Promise<Session | null> {
    if (!isSupabaseConfigured || !supabase) return devAuth.getCurrentSession()
    const { data, error } = await supabase.auth.getSession()
    if (error) throw new Error(error.message)
    return mapSession(data.session?.user.email, data.session?.user.last_sign_in_at ?? undefined)
  },
  async signIn(identifier: string, password: string): Promise<Session> {
    if (!isSupabaseConfigured || !supabase) return devAuth.signIn(identifier, password)
    const { data, error } = await supabase.auth.signInWithPassword({ email: identifier.trim(), password })
    if (error || !data.user?.email) throw new Error(error?.message ?? 'Supabase did not return a signed-in user.')
    return mapSession(data.user.email)!
  },
  async signOut() {
    if (!isSupabaseConfigured || !supabase) { devAuth.signOut(); return }
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error(error.message)
  },
}
