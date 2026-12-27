import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Profile } from '../types/domain'
import { fetchSessionProfile, signInStaff, signOutStaff } from '../lib/auth'
import { supabase } from '../lib/supabase'

interface AuthState {
  profile: Profile | null
  loading: boolean
  error: string | null
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const next = await fetchSessionProfile()
      setProfile(next)
    } catch {
      setProfile(null)
    }
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const next = await fetchSessionProfile()
        if (active) setProfile(next)
      } catch {
        if (active) setProfile(null)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setProfile(null)
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void refresh()
      }
    })
    return () => {
      data.subscription.unsubscribe()
    }
  }, [refresh])

  const signIn = useCallback(async (username: string, password: string) => {
    setError(null)
    try {
      const next = await signInStaff(username, password)
      setProfile(next)
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Sign-in failed.'
      setError(message)
      throw cause
    }
  }, [])

  const signOut = useCallback(async () => {
    await signOutStaff()
    setProfile(null)
  }, [])

  const value = useMemo<AuthState>(
    () => ({ profile, loading, error, signIn, signOut, refresh }),
    [profile, loading, error, signIn, signOut, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
