import { requireClient, supabase, toAppError } from './supabase'
import { staffEmail } from './phone'
import type { Profile } from '../types/domain'

export async function fetchOwnProfile(): Promise<Profile | null> {
  const client = requireClient()
  const { data: auth } = await client.auth.getUser()
  if (!auth.user) return null
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', auth.user.id)
    .maybeSingle()
  if (error) throw toAppError(error)
  if (!data) return null
  return {
    id: data.id,
    phone: data.phone,
    displayName: data.display_name,
    role: data.role,
    isActive: data.is_active,
    createdAt: data.created_at,
  }
}

export async function signInStaff(phone: string, password: string): Promise<Profile> {
  const client = requireClient()
  const { data, error } = await client.auth.signInWithPassword({
    email: staffEmail(phone),
    password,
  })
  if (error) throw toAppError('Wrong number or password.')
  if (!data.user) throw toAppError('Sign-in failed.')

  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle()

  if (profileError) throw toAppError(profileError)
  if (!profile) {
    await client.auth.signOut()
    throw toAppError('This account has no staff profile. Ask the owner to add it.')
  }
  if (!profile.is_active) {
    await client.auth.signOut()
    throw toAppError('This staff account is disabled.')
  }

  return {
    id: profile.id,
    phone: profile.phone,
    displayName: profile.display_name,
    role: profile.role,
    isActive: profile.is_active,
    createdAt: profile.created_at,
  }
}

export async function signOutStaff(): Promise<void> {
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function updateOwnPassword(password: string): Promise<void> {
  const client = requireClient()
  if (password.length < 8) throw toAppError('Use at least 8 characters.')
  const { error } = await client.auth.updateUser({ password })
  if (error) throw toAppError(error.message)
}

export async function fetchSessionProfile(): Promise<Profile | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  if (!data.session) return null
  return fetchOwnProfile()
}
