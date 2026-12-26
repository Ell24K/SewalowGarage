import { isValidPhone } from './phone'

interface Issue {
  message: string
}

interface Result<T> {
  success: boolean
  data: T
  error: { issues: Issue[] }
}

function ok<T>(data: T): Result<T> {
  return { success: true, data, error: { issues: [] } }
}

function fail<T>(data: T, message: string): Result<T> {
  return { success: false, data, error: { issues: [{ message }] } }
}

export interface OrderFormValues {
  buyerName: string
  buyerWhatsapp: string
  quantity: number
  note: string
}

export const createOrderSchema = {
  safeParse(input: { buyerName: string; buyerWhatsapp: string; quantity: number; note?: string }): Result<OrderFormValues> {
    const values: OrderFormValues = {
      buyerName: input.buyerName.trim(),
      buyerWhatsapp: input.buyerWhatsapp.trim(),
      quantity: Number.isFinite(input.quantity) ? Math.trunc(input.quantity) : 1,
      note: (input.note ?? '').trim(),
    }
    if (values.buyerName.length < 2) return fail(values, 'Enter the name for the order.')
    if (values.buyerName.length > 80) return fail(values, 'That name is too long.')
    if (!isValidPhone(values.buyerWhatsapp)) {
      return fail(values, 'Enter a WhatsApp number in international format, e.g. 6281234567890.')
    }
    if (values.quantity < 1 || values.quantity > 50) return fail(values, 'Quantity must be between 1 and 50.')
    if (values.note.length > 500) return fail(values, 'Keep the note under 500 characters.')
    return ok(values)
  },
}

export interface RequestFormValues {
  buyerName: string
  buyerWhatsapp: string
  title: string
  description: string
  baseProductId: string | null
  components: Array<{ code: string; quantity: number }>
}

export const createRequestSchema = {
  safeParse(input: {
    buyerName: string
    buyerWhatsapp: string
    title: string
    description: string
    kind: 'from_zero' | 'modify'
    baseProductId?: string | null
    components: Array<{ code: string; quantity: number }>
  }): Result<RequestFormValues> {
    const values: RequestFormValues = {
      buyerName: input.buyerName.trim(),
      buyerWhatsapp: input.buyerWhatsapp.trim(),
      title: input.title.trim(),
      description: input.description.trim(),
      baseProductId: input.baseProductId ?? null,
      components: input.components,
    }
    if (values.buyerName.length < 2) return fail(values, 'Enter your name.')
    if (!isValidPhone(values.buyerWhatsapp)) {
      return fail(values, 'Enter a WhatsApp number in international format, e.g. 6281234567890.')
    }
    if (values.title.length < 3) return fail(values, 'Give the request a short title.')
    if (values.title.length > 120) return fail(values, 'Keep the title under 120 characters.')
    if (values.description.length < 20) return fail(values, 'Describe the request in at least 20 characters.')
    if (values.description.length > 4000) return fail(values, 'Keep the description under 4000 characters.')
    if (input.kind === 'modify' && !values.baseProductId) {
      return fail(values, 'Choose the skin you want modified.')
    }
    if (values.components.length === 0) return fail(values, 'Select at least one component to price.')
    return ok(values)
  },
}

export interface ReviewFormValues {
  authorName: string
  rating: number
  body: string
}

export const reviewSchema = {
  safeParse(input: { authorName: string; rating: number; body: string }): Result<ReviewFormValues> {
    const values = {
      authorName: input.authorName.trim(),
      rating: Math.trunc(input.rating),
      body: input.body.trim(),
    }
    if (values.authorName.length < 2) return fail(values, 'Enter the name to publish.')
    if (values.rating < 1 || values.rating > 5) return fail(values, 'Pick a rating from 1 to 5.')
    if (values.body.length < 10) return fail(values, 'Write at least 10 characters.')
    if (values.body.length > 1000) return fail(values, 'Keep the review under 1000 characters.')
    return ok(values)
  },
}

export const productFormSchema = {
  safeParse(input: {
    name: string
    sku: string
    slug: string
    price: number
    totalSlots: number
    lowStockThreshold: number
    description: string
  }): Result<typeof input> {
    const values = { ...input, name: input.name.trim(), sku: input.sku.trim(), slug: input.slug.trim() }
    if (values.name.length < 3) return fail(values, 'Product name is too short.')
    if (!/^SG-[A-Z]{3}-\d{3,4}$/.test(values.sku)) {
      return fail(values, 'SKU must look like SG-SKN-001.')
    }
    if (!/^[a-z0-9-]{3,64}$/.test(values.slug)) {
      return fail(values, 'Slug must use lowercase letters, numbers, and dashes.')
    }
    if (!Number.isFinite(values.price) || values.price < 0) return fail(values, 'Price must be zero or more.')
    if (!Number.isInteger(values.totalSlots) || values.totalSlots < 0 || values.totalSlots > 500) {
      return fail(values, 'Total slots must be a whole number from 0 to 500.')
    }
    if (
      !Number.isInteger(values.lowStockThreshold) ||
      values.lowStockThreshold < 0 ||
      values.lowStockThreshold > values.totalSlots
    ) {
      return fail(values, 'Low stock threshold must fit inside the slot count.')
    }
    if (values.description.length < 20) return fail(values, 'Description needs at least 20 characters.')
    return ok(values)
  },
}
