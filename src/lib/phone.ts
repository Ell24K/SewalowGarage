import { staffEmailDomain } from './env'

export function normalizePhone(input: string): string {
  const digits = (input ?? '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8')) return `62${digits}`
  return digits
}

export function isValidPhone(input: string): boolean {
  const digits = normalizePhone(input)
  return digits.length >= 10 && digits.length <= 15 && digits.startsWith('62')
}

export function displayPhone(input: string): string {
  const digits = normalizePhone(input)
  if (!digits.startsWith('62')) return digits
  const rest = digits.slice(2)
  const groups: string[] = []
  let index = 0
  const first = rest.slice(0, 3)
  groups.push(first)
  index = 3
  while (index < rest.length) {
    groups.push(rest.slice(index, index + 4))
    index += 4
  }
  return `+62 ${groups.join('-')}`
}

export function staffEmail(usernameOrEmail: string): string {
  const trimmed = (usernameOrEmail ?? '').trim().toLowerCase()
  if (trimmed.includes('@')) return trimmed
  const clean = trimmed.replace(/[^a-z0-9._-]/g, '')
  return `${clean}@${staffEmailDomain}`
}

export function waLink(phone: string, message?: string): string {
  const digits = normalizePhone(phone)
  const text = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${digits}${text}`
}
