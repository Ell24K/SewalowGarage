import { requireClient, supabase, toAppError } from './supabase'
import { mapProduct } from './products'
import type {
  Announcement,
  ComponentCatalogItem,
  DutyRow,
  Faq,
  ProductWithInventory,
  Review,
  SiteSettings,
} from '../types/domain'

const SELECT_CATALOG = '*'

export async function fetchCatalog(): Promise<ProductWithInventory[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('product_catalog')
    .select(SELECT_CATALOG)
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
  if (error) throw toAppError(error)
  return (data ?? []).map((row) => mapProduct(row))
}

export interface AdminProductRow extends ProductWithInventory {}

export async function fetchAdminProducts(): Promise<AdminProductRow[]> {
  const client = requireClient()
  const { data, error } = await client
    .from('product_catalog')
    .select(SELECT_CATALOG)
    .order('sort_order', { ascending: true })
  if (error) throw toAppError(error)
  return (data ?? []).map((row) => mapProduct(row))
}

export async function fetchProductBySlug(slug: string): Promise<ProductWithInventory | null> {
  const client = requireClient()
  const { data, error } = await client
    .from('product_catalog')
    .select(SELECT_CATALOG)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw toAppError(error)
  if (!data) return null
  return mapProduct(data)
}

export async function fetchSettings(): Promise<SiteSettings | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw toAppError(error)
  if (!data) return null
  return {
    businessName: data.business_name,
    tagline: data.tagline,
    aboutShort: data.about_short,
    aboutLong: data.about_long,
    ownerWhatsapp: data.owner_whatsapp,
    adminWhatsapp: data.admin_whatsapp,
    ownerName: data.owner_name,
    adminName: data.admin_name,
    discordUrl: data.discord_url,
    whatsappChannelUrl: data.whatsapp_channel_url,
    heroHeadline: data.hero_headline,
    heroSubheadline: data.hero_subheadline,
    shopOpen: data.shop_open,
    orderExpiryMinutes: data.order_expiry_minutes,
    paymentInstructions: data.payment_instructions,
    termsText: data.terms_text,
    privacyText: data.privacy_text,
    updatedAt: data.updated_at,
  }
}

export async function saveSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  const client = requireClient()
  const payload: {
    business_name?: string
    tagline?: string
    about_short?: string
    about_long?: string
    owner_whatsapp?: string
    admin_whatsapp?: string
    owner_name?: string
    admin_name?: string
    discord_url?: string
    whatsapp_channel_url?: string
    hero_headline?: string
    hero_subheadline?: string
    shop_open?: boolean
    order_expiry_minutes?: number
    payment_instructions?: string
    terms_text?: string
    privacy_text?: string
  } = {}
  if (patch.businessName !== undefined) payload.business_name = patch.businessName
  if (patch.tagline !== undefined) payload.tagline = patch.tagline
  if (patch.aboutShort !== undefined) payload.about_short = patch.aboutShort
  if (patch.aboutLong !== undefined) payload.about_long = patch.aboutLong
  if (patch.ownerWhatsapp !== undefined) payload.owner_whatsapp = patch.ownerWhatsapp
  if (patch.adminWhatsapp !== undefined) payload.admin_whatsapp = patch.adminWhatsapp
  if (patch.ownerName !== undefined) payload.owner_name = patch.ownerName
  if (patch.adminName !== undefined) payload.admin_name = patch.adminName
  if (patch.discordUrl !== undefined) payload.discord_url = patch.discordUrl
  if (patch.whatsappChannelUrl !== undefined) payload.whatsapp_channel_url = patch.whatsappChannelUrl
  if (patch.heroHeadline !== undefined) payload.hero_headline = patch.heroHeadline
  if (patch.heroSubheadline !== undefined) payload.hero_subheadline = patch.heroSubheadline
  if (patch.shopOpen !== undefined) payload.shop_open = patch.shopOpen
  if (patch.orderExpiryMinutes !== undefined) payload.order_expiry_minutes = patch.orderExpiryMinutes
  if (patch.paymentInstructions !== undefined) payload.payment_instructions = patch.paymentInstructions
  if (patch.termsText !== undefined) payload.terms_text = patch.termsText
  if (patch.privacyText !== undefined) payload.privacy_text = patch.privacyText

  const { error } = await client.from('site_settings').update(payload).eq('id', 1)
  if (error) throw toAppError(error)
  const next = await fetchSettings()
  if (!next) throw toAppError('Settings row missing.')
  return next
}

export async function fetchFaqs(): Promise<Faq[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('faqs')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
  if (error) throw toAppError(error)
  return (data ?? []).map((row) => ({
    id: row.id,
    question: row.question,
    answer: row.answer,
    sortOrder: row.sort_order,
    isPublished: row.is_published,
  }))
}

export async function fetchAnnouncements(limit = 3): Promise<Announcement[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('is_published', true)
    .order('published_at', { ascending: false })
    .limit(limit)
  if (error) throw toAppError(error)
  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    level: row.level,
    isPublished: row.is_published,
    publishedAt: row.published_at,
    createdAt: row.created_at,
  }))
}

export async function fetchReviews(options?: { productId?: string; limit?: number }): Promise<Review[]> {
  if (!supabase) return []
  let query = supabase
    .from('reviews')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
  if (options?.productId) query = query.eq('product_id', options.productId)
  if (options?.limit) query = query.limit(options.limit)
  const { data, error } = await query
  if (error) throw toAppError(error)
  return (data ?? []).map((row) => ({
    id: row.id,
    productId: row.product_id,
    authorName: row.author_name,
    rating: row.rating,
    body: row.body,
    status: row.status,
    isFeatured: row.is_featured,
    createdAt: row.created_at,
  }))
}

export async function fetchDuty(): Promise<DutyRow[]> {
  const client = requireClient()
  const { data, error } = await client.rpc('public_duty_status')
  if (error) throw toAppError(error)
  const rows = (data ?? []) as Array<{
    role: 'owner' | 'admin'
    is_live: boolean
    note: string | null
    updated_at: string
  }>
  const settings = await fetchSettings()
  return rows.map((row) => ({
    adminId: row.role,
    displayName: row.role === 'owner' ? settings?.ownerName ?? 'Owner' : settings?.adminName ?? 'Admin',
    role: row.role,
    status: row.is_live ? 'online' : 'offline',
    note: row.note,
    updatedAt: row.updated_at,
  }))
}

export async function fetchComponentCatalog(): Promise<ComponentCatalogItem[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('component_catalog')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
  if (error) throw toAppError(error)
  return (data ?? []).map((row) => ({
    id: row.id,
    code: row.code,
    label: row.label,
    description: row.description,
    kind: row.kind,
    price: row.price,
    isActive: row.is_active,
    sortOrder: row.sort_order,
  }))
}
