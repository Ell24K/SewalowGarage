import { requireClient, supabase, toAppError } from './supabase'
import { mapProduct } from './products'
import type {
  Announcement,
  ComponentCatalogItem,
  DutyRow,
  Faq,
  ProductWithInventory,
  SiteSettings,
  StaffRole,
  StoreCategory,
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
    displayName: row.role === 'owner' ? settings?.ownerName ?? 'Dika' : settings?.adminName ?? 'Pierre',
    role: row.role,
    status: row.is_live ? 'online' : 'offline',
    note: row.note,
    updatedAt: row.updated_at,
  }))
}

const DEFAULT_CATEGORIES: StoreCategory[] = [
  {
    id: 'cat-samp-skins',
    slug: 'samp_skins',
    label: 'SA-MP Skins',
    description: 'Character skins, packs, and sets tested on live servers.',
    sortOrder: 10,
    isActive: true,
  },
  {
    id: 'cat-tools',
    slug: 'tools',
    label: 'Tools',
    description: 'Utilities for texture packing, model checks, and server assets.',
    sortOrder: 20,
    isActive: true,
  },
  {
    id: 'cat-other',
    slug: 'other',
    label: 'Other Things',
    description: 'Branding, audits, and work that is not a skin or a tool.',
    sortOrder: 30,
    isActive: true,
  },
]

const DEFAULT_ROLES: StaffRole[] = [
  {
    id: 'role-owner',
    slug: 'owner',
    name: 'Owner',
    level: 100,
    description: 'Full access to workshop, roles, categories, and settings.',
    canManageRolesCategories: true,
  },
  {
    id: 'role-admin',
    slug: 'admin',
    name: 'Admin',
    level: 80,
    description: 'Manages orders, requests, products, roles, and categories.',
    canManageRolesCategories: true,
  },
]

const LS_CATEGORIES_KEY = 'sg_store_categories'
const LS_ROLES_KEY = 'sg_staff_roles'

export async function fetchStoreCategories(): Promise<StoreCategory[]> {
  if (supabase) {
    try {
      const { data, error } = await (supabase as unknown as {
        from: (t: string) => {
          select: (s: string) => {
            order: (c: string, o: { ascending: boolean }) => Promise<{ data: unknown[] | null; error: unknown }>
          }
        }
      })
        .from('store_categories')
        .select('*')
        .order('sort_order', { ascending: true })
      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((raw) => {
          const r = raw as Record<string, unknown>
          return {
            id: String(r.id),
            slug: String(r.slug),
            label: String(r.label),
            description: String(r.description ?? ''),
            sortOrder: Number(r.sort_order ?? 100),
            isActive: Boolean(r.is_active ?? true),
          }
        })
      }
    } catch {
      // Fallback to localStorage/defaults if migration not yet applied
    }
  }
  try {
    const raw = localStorage.getItem(LS_CATEGORIES_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as StoreCategory[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // ignore
  }
  return DEFAULT_CATEGORIES
}

export async function saveStoreCategory(cat: Omit<StoreCategory, 'id'> & { id?: string }): Promise<StoreCategory[]> {
  const existing = await fetchStoreCategories()
  const slug = cat.slug.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_')
  if (supabase) {
    try {
      const client = requireClient() as unknown as {
        from: (t: string) => {
          upsert: (v: unknown, o: { onConflict: string }) => Promise<{ error: unknown }>
        }
      }
      const { error } = await client.from('store_categories').upsert(
        {
          ...(cat.id && !cat.id.startsWith('cat-') ? { id: cat.id } : {}),
          slug,
          label: cat.label.trim(),
          description: cat.description.trim(),
          sort_order: cat.sortOrder,
          is_active: cat.isActive,
        },
        { onConflict: 'slug' },
      )
      if (!error) return fetchStoreCategories()
    } catch {
      // Fallback to localStorage
    }
  }
  const next = cat.id
    ? existing.map((item) => (item.id === cat.id ? { ...cat, id: cat.id, slug } : item))
    : [...existing.filter((item) => item.slug !== slug), { ...cat, id: `cat-${Date.now()}`, slug }]
  next.sort((a, b) => a.sortOrder - b.sortOrder)
  localStorage.setItem(LS_CATEGORIES_KEY, JSON.stringify(next))
  return next
}

export async function deleteStoreCategory(id: string): Promise<StoreCategory[]> {
  const existing = await fetchStoreCategories()
  if (supabase && !id.startsWith('cat-')) {
    try {
      const client = requireClient() as unknown as {
        from: (t: string) => {
          delete: () => { eq: (c: string, v: string) => Promise<{ error: unknown }> }
        }
      }
      const { error } = await client.from('store_categories').delete().eq('id', id)
      if (!error) return fetchStoreCategories()
    } catch {
      // Fallback
    }
  }
  const next = existing.filter((item) => item.id !== id)
  localStorage.setItem(LS_CATEGORIES_KEY, JSON.stringify(next))
  return next
}

export async function fetchStaffRoles(): Promise<StaffRole[]> {
  if (supabase) {
    try {
      const { data, error } = await (supabase as unknown as {
        from: (t: string) => {
          select: (s: string) => {
            order: (c: string, o: { ascending: boolean }) => Promise<{ data: unknown[] | null; error: unknown }>
          }
        }
      })
        .from('staff_roles')
        .select('*')
        .order('level', { ascending: false })
      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((raw) => {
          const r = raw as Record<string, unknown>
          return {
            id: String(r.id),
            slug: String(r.slug),
            name: String(r.name),
            level: Number(r.level ?? 10),
            description: String(r.description ?? ''),
            canManageRolesCategories: Boolean(r.can_manage_roles_categories),
            createdAt: typeof r.created_at === 'string' ? r.created_at : undefined,
          }
        })
      }
    } catch {
      // Fallback
    }
  }
  try {
    const raw = localStorage.getItem(LS_ROLES_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as StaffRole[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.sort((a, b) => b.level - a.level)
    }
  } catch {
    // ignore
  }
  return DEFAULT_ROLES
}

export async function saveStaffRole(role: Omit<StaffRole, 'id'> & { id?: string }): Promise<StaffRole[]> {
  const existing = await fetchStaffRoles()
  const slug = role.slug.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_')
  if (supabase) {
    try {
      const client = requireClient() as unknown as {
        from: (t: string) => {
          upsert: (v: unknown, o: { onConflict: string }) => Promise<{ error: unknown }>
        }
      }
      const { error } = await client.from('staff_roles').upsert(
        {
          ...(role.id && !role.id.startsWith('role-') ? { id: role.id } : {}),
          slug,
          name: role.name.trim(),
          level: Math.max(1, Math.min(1000, Math.round(role.level))),
          description: role.description.trim(),
          can_manage_roles_categories: role.canManageRolesCategories,
        },
        { onConflict: 'slug' },
      )
      if (!error) return fetchStaffRoles()
    } catch {
      // Fallback
    }
  }
  const next = role.id
    ? existing.map((item) => (item.id === role.id ? { ...role, id: role.id, slug } : item))
    : [...existing.filter((item) => item.slug !== slug), { ...role, id: `role-${Date.now()}`, slug }]
  next.sort((a, b) => b.level - a.level)
  localStorage.setItem(LS_ROLES_KEY, JSON.stringify(next))
  return next
}

export async function deleteStaffRole(id: string): Promise<StaffRole[]> {
  const existing = await fetchStaffRoles()
  if (supabase && !id.startsWith('role-')) {
    try {
      const client = requireClient() as unknown as {
        from: (t: string) => {
          delete: () => { eq: (c: string, v: string) => Promise<{ error: unknown }> }
        }
      }
      const { error } = await client.from('staff_roles').delete().eq('id', id)
      if (!error) return fetchStaffRoles()
    } catch {
      // Fallback
    }
  }
  const next = existing.filter((item) => item.id !== id)
  localStorage.setItem(LS_ROLES_KEY, JSON.stringify(next))
  return next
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
