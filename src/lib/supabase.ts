import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from './env'

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'sewalow-auth',
      },
    })
  : null

export function requireClient(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
  }
  return supabase
}

export class AppError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'AppError'
    this.code = code
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error
  if (typeof error === 'string') return new AppError(error)
  if (error && typeof error === 'object') {
    const record = error as { message?: string; details?: string; hint?: string; code?: string }
    const message = record.message || record.details || 'Something went wrong.'
    return new AppError(mapDatabaseError(record.code, message), record.code)
  }
  return new AppError('Something went wrong.')
}

function mapDatabaseError(code: string | undefined, fallback: string): string {
  switch (code) {
    case '23505':
      return 'That record already exists.'
    case '23503':
      return 'This record is still linked to other data.'
    case '42501':
      return 'You do not have permission to do that.'
    case 'PGRST116':
      return 'Record not found.'
    case 'P0001':
      return fallback
    default:
      return fallback
  }
}
