const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseUrl = (rawUrl ?? '').trim().replace(/\/$/, '')
export const supabaseAnonKey = (rawKey ?? '').trim()

export const isSupabaseConfigured =
  supabaseUrl.startsWith('https://') && supabaseAnonKey.length > 40

export const siteUrl = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? '').trim()

export const staffEmailDomain = 'staff.sewalowgarage.com'

export const defaultOwnerWhatsapp = '6282130262618'
export const defaultAdminWhatsapp = '628984918520'

export const ownerWhatsapp = defaultOwnerWhatsapp
export const adminWhatsapp = defaultAdminWhatsapp

export const brand = {
  name: 'Sewalow Garage',
  short: 'Sewalow',
  tagline: 'SA-MP skins, built in the garage',
  currency: 'IDR',
}
