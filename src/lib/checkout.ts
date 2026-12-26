import { requireClient, toAppError } from './supabase'
import { uploadPaymentProof } from './storage'
import type { OrderResult, RequestResult, RouteTarget } from '../types/domain'
import { formatPrice } from './format'
import { normalizePhone } from './phone'
import type { Json } from '../types/database'

const CHECKOUT_ERRORS: Record<string, string> = {
  PRODUCT_UNAVAILABLE: 'That product is not available right now.',
  INSUFFICIENT_SLOTS: 'Someone else took the remaining slots. Try a smaller quantity.',
  SHOP_CLOSED: 'The shop is closed for new orders. Check back soon.',
  INVALID_NAME: 'Enter your name as it should appear on the order.',
  INVALID_PHONE: 'Enter a WhatsApp number in international format, for example 6281234567890.',
  ORDER_NOT_FOUND: 'That order code does not exist.',
  ORDER_EXPIRED: 'This order expired and its slots were released.',
  ORDER_LOCKED: 'This order was already processed by an admin.',
}

export function checkoutErrorMessage(raw: string): string {
  const key = Object.keys(CHECKOUT_ERRORS).find((code) => raw.includes(code))
  return key ? CHECKOUT_ERRORS[key] : raw
}

export interface CheckoutInput {
  productId: string
  quantity: number
  buyerName: string
  buyerWhatsapp: string
  buyerNote?: string
  productName: string
  productPrice: number
}

export function buildOrderMessage(params: {
  orderCode: string
  productName: string
  quantity: number
  total: number
  buyerName: string
  expiresAt: string
  target: RouteTarget
}): string {
  const lines = [
    `Sewalow Garage — new order ${params.orderCode}`,
    `Product: ${params.productName}`,
    `Quantity: ${params.quantity}`,
    `Total: ${formatPrice(params.total)}`,
    `Buyer: ${params.buyerName}`,
    `Payment must be confirmed before ${new Date(params.expiresAt).toLocaleString('en-GB')}`,
    `Routed to: ${params.target === 'owner' ? 'Owner' : 'Admin'}`,
  ]
  return lines.join('\n')
}

export async function createOrder(input: CheckoutInput): Promise<OrderResult> {
  const client = requireClient()
  const phone = normalizePhone(input.buyerWhatsapp)
  const { data, error } = await client.rpc('checkout_create_order', {
    p_product_id: input.productId,
    p_quantity: input.quantity,
    p_buyer_name: input.buyerName.trim(),
    p_buyer_whatsapp: phone,
    p_buyer_note: input.buyerNote?.trim() || null,
  })
  if (error) throw toAppError(checkoutErrorMessage(error.message))

  const row = Array.isArray(data) ? data[0] : undefined
  if (!row) throw toAppError('The order was not created. Try again.')

  const settingsPhone = await resolveTargetPhone(row.route_target)
  const message = buildOrderMessage({
    orderCode: row.order_code,
    productName: input.productName,
    quantity: input.quantity,
    total: row.total_price,
    buyerName: input.buyerName.trim(),
    expiresAt: row.expires_at,
    target: row.route_target,
  })

  return {
    orderCode: row.order_code,
    totalPrice: row.total_price,
    expiresAt: row.expires_at,
    routeTarget: row.route_target,
    whatsappUrl: `https://wa.me/${settingsPhone}?text=${encodeURIComponent(message)}`,
  }
}

async function resolveTargetPhone(target: RouteTarget): Promise<string> {
  const client = requireClient()
  const { data } = await client
    .from('site_settings')
    .select('owner_whatsapp, admin_whatsapp')
    .eq('id', 1)
    .maybeSingle()
  const owner = data?.owner_whatsapp ?? ''
  const admin = data?.admin_whatsapp ?? ''
  return target === 'owner' ? owner : admin
}

export async function attachPaymentProof(
  orderCode: string,
  file: File,
  reference?: string,
): Promise<void> {
  const client = requireClient()
  const path = await uploadPaymentProof(file, orderCode)
  const { error } = await client.rpc('checkout_attach_payment', {
    p_order_code: orderCode,
    p_proof_path: path,
    p_reference: reference?.trim() || null,
  })
  if (error) throw toAppError(checkoutErrorMessage(error.message))
}

export function buildRequestMessage(params: {
  requestCode: string
  kind: 'from_zero' | 'modify'
  title: string
  estimate: number | null
  buyerName: string
  target: RouteTarget
}): string {
  return [
    `Sewalow Garage — custom request ${params.requestCode}`,
    `Type: ${params.kind === 'modify' ? 'Modify an existing skin' : 'Build from zero'}`,
    `Title: ${params.title}`,
    `Estimate: ${params.estimate === null ? 'To be quoted' : formatPrice(params.estimate)}`,
    `Buyer: ${params.buyerName}`,
    `Routed to: ${params.target === 'owner' ? 'Owner' : 'Admin'}`,
  ].join('\n')
}

export interface CustomRequestInput {
  kind: 'from_zero' | 'modify'
  title: string
  description: string
  buyerName: string
  buyerWhatsapp: string
  baseProductId?: string | null
  components: Array<{ code: string; quantity: number }>
  files?: string[]
}

export async function submitCustomRequest(input: CustomRequestInput): Promise<RequestResult> {
  const client = requireClient()
  const { data, error } = await client.rpc('create_custom_request', {
    p_kind: input.kind,
    p_title: input.title.trim(),
    p_description: input.description.trim(),
    p_buyer_name: input.buyerName.trim(),
    p_buyer_whatsapp: normalizePhone(input.buyerWhatsapp),
    p_base_product_id: input.baseProductId ?? null,
    p_components: input.components as unknown as Json,
    p_files: input.files ?? [],
  })
  if (error) throw toAppError(checkoutErrorMessage(error.message))

  const row = Array.isArray(data) ? data[0] : undefined
  if (!row) throw toAppError('The request was not created. Try again.')

  const settingsPhone = await resolveTargetPhone(row.route_target)
  const message = buildRequestMessage({
    requestCode: row.request_code,
    kind: input.kind,
    title: input.title.trim(),
    estimate: row.estimated_price,
    buyerName: input.buyerName.trim(),
    target: row.route_target,
  })

  return {
    requestCode: row.request_code,
    trackingToken: row.tracking_token,
    estimatedPrice: row.estimated_price,
    routeTarget: row.route_target,
    whatsappUrl: `https://wa.me/${settingsPhone}?text=${encodeURIComponent(message)}`,
  }
}

export async function submitReview(input: {
  productId: string | null
  authorName: string
  rating: number
  body: string
}): Promise<void> {
  const client = requireClient()
  const { error } = await client.rpc('submit_review', {
    p_product_id: input.productId,
    p_author_name: input.authorName.trim(),
    p_rating: input.rating,
    p_body: input.body.trim(),
  })
  if (error) throw toAppError(error.message)
}

export async function expireStaleOrders(): Promise<number> {
  const client = requireClient()
  const { data, error } = await client.rpc('expire_stale_orders')
  if (error) throw toAppError(error)
  return Number(data ?? 0)
}
