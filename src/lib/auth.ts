import { requireClient, supabase, toAppError } from './supabase'
import { staffEmail } from './phone'
import type { Profile } from '../types/domain'

function mapProfileRow(data: Record<string, unknown>): Profile {
  const role = (data.role as Profile['role']) ?? 'admin'
  const fallbackUsername = role === 'owner' ? 'dika' : 'admin'
  return {
    id: String(data.id ?? ''),
    username: typeof data.username === 'string' && data.username ? data.username : fallbackUsername,
    phone: typeof data.phone === 'string' ? data.phone : null,
    displayName: typeof data.display_name === 'string' && data.display_name ? data.display_name : role === 'owner' ? 'Dika' : 'Pierre',
    role,
    isActive: Boolean(data.is_active),
    createdAt: String(data.created_at ?? ''),
  }
}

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
  return mapProfileRow(data as Record<string, unknown>)
}

export async function signInStaff(username: string, password: string): Promise<Profile> {
  const client = requireClient()
  const { data, error } = await client.auth.signInWithPassword({
    email: staffEmail(username),
    password,
  })
  if (error) throw toAppError('Wrong username or password.')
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

  return mapProfileRow(profile as Record<string, unknown>)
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
