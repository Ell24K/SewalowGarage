export type UserRole = 'owner' | 'admin'
export type ProductCategory = string
export type ProductStatus = 'available' | 'low_stock' | 'sold_out' | 'hidden'
export type OrderStatus =
  | 'pending'
  | 'payment_review'
  | 'paid'
  | 'delivered'
  | 'cancelled'
  | 'expired'
export type DutyStatus = 'online' | 'busy' | 'offline'
export type RequestStatus =
  | 'submitted'
  | 'reviewing'
  | 'quoted'
  | 'accepted'
  | 'in_progress'
  | 'delivered'
  | 'declined'
  | 'cancelled'
export type RequestKind = 'from_zero' | 'modify'
export type AnnouncementLevel = 'info' | 'warning' | 'success'
export type RouteTarget = 'owner' | 'admin'

export interface Profile {
  id: string
  username: string
  phone?: string | null
  displayName: string
  role: UserRole
  isActive: boolean
  createdAt: string
}

export interface StaffRole {
  id: string
  slug: string
  name: string
  level: number
  description: string
  canManageRolesCategories: boolean
  createdAt?: string
}

export interface StoreCategory {
  id: string
  slug: string
  label: string
  description: string
  sortOrder: number
  isActive: boolean
}

export interface SiteSettings {
  businessName: string
  tagline: string
  aboutShort: string
  aboutLong: string
  ownerWhatsapp: string
  adminWhatsapp: string
  ownerName: string
  adminName: string
  discordUrl: string
  whatsappChannelUrl: string
  heroHeadline: string
  heroSubheadline: string
  shopOpen: boolean
  orderExpiryMinutes: number
  paymentInstructions: string
  termsText: string
  privacyText: string
  updatedAt: string
}

export interface Product {
  id: string
  sku: string
  slug: string
  name: string
  category: ProductCategory
  price: number
  description: string
  specs: Record<string, string>
  compatibility: string
  thumbnailPath: string | null
  images: string[]
  totalSlots: number
  lowStockThreshold: number
  isBestSeller: boolean
  isFeatured: boolean
  isPublished: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface ProductWithInventory extends Product {
  soldSlots: number
  availableSlots: number
  reservedSlots: number
  status: ProductStatus
  salesCount: number
}

export interface SlotSummary {
  productId: string
  sold: number
  reserved: number
  available: number
}

export interface Order {
  id: string
  orderCode: string
  userId: string | null
  productId: string
  productName: string
  productSku: string
  quantity: number
  unitPrice: number
  totalPrice: number
  buyerName: string
  buyerWhatsapp: string
  buyerNote: string | null
  status: OrderStatus
  paymentProofPath: string | null
  paymentReference: string | null
  paymentSubmittedAt: string | null
  assignedAdminId: string | null
  routeTarget: RouteTarget | null
  adminNote: string | null
  expiresAt: string
  paidAt: string | null
  deliveredAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CustomRequest {
  id: string
  requestCode: string
  userId: string | null
  kind: RequestKind
  baseProductId: string | null
  baseProductName: string | null
  title: string
  description: string
  referenceFiles: string[]
  status: RequestStatus
  estimatedDays: number | null
  quotedPrice: number | null
  quoteNote: string | null
  quotedAt: string | null
  buyerName: string
  buyerWhatsapp: string
  assignedAdminId: string | null
  routeTarget: RouteTarget | null
  adminNote: string | null
  createdAt: string
  updatedAt: string
  components: RequestComponentLine[]
}

export interface ComponentCatalogItem {
  id: string
  code: string
  label: string
  description: string
  kind: RequestKind
  price: number
  isActive: boolean
  sortOrder: number
}

export interface RequestComponentLine {
  id: string
  requestId: string
  componentId: string | null
  label: string
  price: number
  quantity: number
}

export interface Faq {
  id: string
  question: string
  answer: string
  sortOrder: number
  isPublished: boolean
}

export interface Announcement {
  id: string
  title: string
  body: string
  level: AnnouncementLevel
  isPublished: boolean
  publishedAt: string | null
  createdAt: string
}

export interface DutyRow {
  adminId: string
  displayName: string
  role: UserRole
  status: DutyStatus
  note: string | null
  updatedAt: string
}

export interface MonthlyReport {
  period: string
  revenue: number
  orderCount: number
  deliveredCount: number
  cancelledCount: number
  requestCount: number
  requestRevenue: number
  averageOrder: number
  bestSellers: Array<{ name: string; sku: string; quantity: number; revenue: number }>
  storagePath: string | null
  createdAt: string
}

export interface ReportOrderLine {
  orderCode: string
  createdAt: string
  productName: string
  productSku: string
  quantity: number
  totalPrice: number
  status: OrderStatus
  buyerName: string
  buyerWhatsapp: string
  routeTarget: RouteTarget | null
}

export interface AuditEntry {
  id: string
  actorPhone: string | null
  action: string
  entity: string
  entityId: string | null
  detail: Record<string, unknown>
  createdAt: string
}

export interface OrderResult {
  orderCode: string
  totalPrice: number
  expiresAt: string
  routeTarget: RouteTarget
  whatsappUrl: string
}

export interface RequestResult {
  requestCode: string
  trackingToken: string
  estimatedPrice: number | null
  routeTarget: RouteTarget
  whatsappUrl: string
}

export interface StaffSession {
  profile: Profile
  token: string
}
