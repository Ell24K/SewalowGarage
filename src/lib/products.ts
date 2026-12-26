import type { ProductCategory, ProductStatus, ProductWithInventory } from '../types/domain'
import type { Views } from '../types/database'

type CatalogRow = Views<'product_catalog'>

export function computeStatus(input: {
  availableSlots: number
  totalSlots: number
  lowStockThreshold: number
  isPublished: boolean
}): ProductStatus {
  if (!input.isPublished) return 'hidden'
  if (input.totalSlots <= 0) return 'sold_out'
  if (input.availableSlots <= 0) return 'sold_out'
  if (input.availableSlots <= Math.max(1, input.lowStockThreshold)) return 'low_stock'
  return 'available'
}

export function normalizeSpecs(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const entries = Object.entries(value as Record<string, unknown>)
  const result: Record<string, string> = {}
  for (const [key, raw] of entries) {
    if (raw === null || raw === undefined) continue
    result[key] = typeof raw === 'string' ? raw : String(raw)
  }
  return result
}

export function mapProduct(row: CatalogRow): ProductWithInventory {
  const soldSlots = Number(row.sold_slots ?? 0)
  const reservedSlots = Number(row.reserved_slots ?? 0)
  const availableSlots = Number(row.available_slots ?? 0)
  const totalSlots = Number(row.total_slots ?? 0)
  const lowStockThreshold = Number(row.low_stock_threshold ?? 0)
  const ratingAverage =
    row.rating_average === null || row.rating_average === undefined ? null : Number(row.rating_average)

  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    name: row.name,
    category: row.category as ProductCategory,
    price: Number(row.price),
    description: row.description ?? '',
    specs: normalizeSpecs(row.specs),
    compatibility: row.compatibility ?? '',
    thumbnailPath: row.thumbnail_path,
    images: Array.isArray(row.images) ? row.images : [],
    totalSlots,
    lowStockThreshold,
    isBestSeller: Boolean(row.is_best_seller),
    isFeatured: Boolean(row.is_featured),
    isPublished: Boolean(row.is_published),
    sortOrder: Number(row.sort_order ?? 100),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    soldSlots,
    reservedSlots,
    availableSlots,
    status: computeStatus({ availableSlots, totalSlots, lowStockThreshold, isPublished: row.is_published }),
    salesCount: Number(row.sales_count ?? 0),
    ratingAverage,
    ratingCount: Number(row.rating_count ?? 0),
  }
}

export const categoryLabels: Record<ProductCategory, string> = {
  samp_skins: 'SA-MP Skins',
  tools: 'Tools',
  other: 'Other Things',
}

export const categoryDescriptions: Record<ProductCategory, string> = {
  samp_skins: 'Character skins, packs, and sets tested on live servers.',
  tools: 'Utilities for texture packing, model checks, and server assets.',
  other: 'Branding, audits, and work that is not a skin or a tool.',
}

export const statusLabels: Record<ProductStatus, string> = {
  available: 'Available',
  low_stock: 'Low stock',
  sold_out: 'Sold out',
  hidden: 'Hidden',
}
