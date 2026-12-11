import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authProvider } from '../services/auth/authProvider'
import { devAuth } from '../services/auth/devAuth'
import { dataProvider } from '../services/repositories/provider'
import type { LocalState, ResourceDraft, Session, IconName } from '../types'

interface AppContextValue {
  state: LocalState
  session: Session | null
  loading: boolean
  authLoading: boolean
  providerMode: 'local' | 'supabase'
  refresh: () => Promise<void>
  createResource: (draft: ResourceDraft) => Promise<void>
  updateResource: (id: string, draft: ResourceDraft) => Promise<void>
  deleteResource: (id: string) => Promise<void>
  createTag: (name: string) => Promise<string>
  updateTag: (id: string, name: string) => Promise<void>
  deleteTag: (id: string) => Promise<void>
  createType: (name: string, icon: IconName) => Promise<string>
  updateType: (id: string, name: string, icon: IconName) => Promise<void>
  deleteType: (id: string) => Promise<boolean>
  signIn: (identifier: string, password: string) => Promise<Session>
  signOut: () => Promise<void>
  resetDemoData: () => Promise<void>
}

const emptyState: LocalState = { resources: [], tags: [], types: [] }
const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LocalState>(emptyState)
  const [session, setSession] = useState<Session | null>(() => dataProvider.mode === 'local' ? devAuth.getCurrentSession() : null)
  const [loading, setLoading] = useState(true)
  const [authLoading, setAuthLoading] = useState(dataProvider.mode === 'supabase')

  const refresh = useCallback(async () => {
    setLoading(true)
    try { setState(await dataProvider.getState()) } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    void authProvider.getCurrentSession().then(async (nextSession) => { setSession(nextSession); await refresh() }).catch(() => setSession(null)).finally(() => setAuthLoading(false))
  }, [refresh])

  const value = useMemo<AppContextValue>(() => ({
    state,
    session,
    loading,
    authLoading,
    providerMode: dataProvider.mode,
    refresh,
    createResource: async (draft) => { await dataProvider.createResource(draft); await refresh() },
    updateResource: async (id, draft) => { await dataProvider.updateResource(id, draft); await refresh() },
    deleteResource: async (id) => { await dataProvider.deleteResource(id); await refresh() },
    createTag: async (name) => { const tag = await dataProvider.createTag(name); await refresh(); return tag.id },
    updateTag: async (id, name) => { await dataProvider.updateTag(id, name); await refresh() },
    deleteTag: async (id) => { await dataProvider.deleteTag(id); await refresh() },
    createType: async (name, icon) => { const type = await dataProvider.createType(name, icon); await refresh(); return type.id },
    updateType: async (id, name, icon) => { await dataProvider.updateType(id, name, icon); await refresh() },
    deleteType: async (id) => { const deleted = await dataProvider.deleteType(id); await refresh(); return deleted },
    signIn: async (identifier, password) => { const nextSession = await authProvider.signIn(identifier, password); setSession(nextSession); await refresh(); return nextSession },
    signOut: async () => { await authProvider.signOut(); setSession(null); await refresh() },
    resetDemoData: async () => { setState(await dataProvider.resetDemoData()) },
  }), [authLoading, loading, refresh, session, state])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used inside AppProvider')
  return value
}
