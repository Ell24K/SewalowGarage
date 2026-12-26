import { requireClient, toAppError } from './supabase'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

export const PRODUCT_BUCKET = 'product-images'
export const PROOF_BUCKET = 'payment-proofs'
export const REFERENCE_BUCKET = 'request-references'
export const REPORT_BUCKET = 'monthly-reports'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const MAX_PROOF_BYTES = 4 * 1024 * 1024
const MAX_REFERENCE_BYTES = 8 * 1024 * 1024

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const PROOF_TYPES = [...IMAGE_TYPES, 'application/pdf']
const REFERENCE_TYPES = [...PROOF_TYPES, 'application/zip', 'application/x-zip-compressed']

function extensionOf(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (fromName && fromName.length <= 5) return fromName
  const fromType = file.type.split('/').pop() ?? 'bin'
  return fromType === 'jpeg' ? 'jpg' : fromType
}

function assertFile(file: File, allowed: string[], maxBytes: number): void {
  if (!allowed.includes(file.type)) {
    throw toAppError('That file type is not accepted.')
  }
  if (file.size > maxBytes) {
    throw toAppError(`Files must be under ${Math.round(maxBytes / (1024 * 1024))} MB.`)
  }
  if (file.size === 0) {
    throw toAppError('That file is empty.')
  }
}

async function upload(
  client: SupabaseClient<Database>,
  bucket: string,
  path: string,
  file: File,
): Promise<string> {
  const { error } = await client.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  if (error) throw toAppError(error)
  return path
}

export async function uploadProductImage(file: File, slug: string): Promise<string> {
  const client = requireClient()
  assertFile(file, IMAGE_TYPES, MAX_IMAGE_BYTES)
  const path = `${slug}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensionOf(file)}`
  return upload(client, PRODUCT_BUCKET, path, file)
}

export async function uploadPaymentProof(file: File, orderCode: string): Promise<string> {
  const client = requireClient()
  assertFile(file, PROOF_TYPES, MAX_PROOF_BYTES)
  const path = `${orderCode}/${Date.now()}.${extensionOf(file)}`
  return upload(client, PROOF_BUCKET, path, file)
}

export async function uploadReferenceFiles(files: File[], batchId: string): Promise<string[]> {
  const client = requireClient()
  const paths: string[] = []
  for (const file of files.slice(0, 6)) {
    assertFile(file, REFERENCE_TYPES, MAX_REFERENCE_BYTES)
  }
  for (const file of files.slice(0, 6)) {
    const path = `${batchId}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${extensionOf(file)}`
    paths.push(await upload(client, REFERENCE_BUCKET, path, file))
  }
  return paths
}

export function productImageUrl(path: string | null | undefined): string | null {
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path
  const client = requireClient()
  const normalized = path.replace(/^product-images\//, '')
  const { data } = client.storage.from(PRODUCT_BUCKET).getPublicUrl(normalized)
  return data.publicUrl
}

export async function signedUrl(bucket: string, path: string, expiresIn = 300): Promise<string> {
  const client = requireClient()
  const { data, error } = await client.storage.from(bucket).createSignedUrl(path, expiresIn)
  if (error) throw toAppError(error)
  return data.signedUrl
}

export async function uploadReportFile(path: string, blob: Blob): Promise<string> {
  const client = requireClient()
  const { error } = await client.storage.from(REPORT_BUCKET).upload(path, blob, {
    cacheControl: '0',
    upsert: true,
    contentType: blob.type || 'application/octet-stream',
  })
  if (error) throw toAppError(error)
  return path
}
