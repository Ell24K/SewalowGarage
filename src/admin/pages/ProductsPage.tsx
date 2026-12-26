import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Package, Star, ImagePlus, Trash2 } from 'lucide-react'
import { PageHeader, DataTable, Th, Td, Modal } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { StatusPill } from '../../components/ui/Pill'
import { Button } from '../../components/ui/Button'
import { Checkbox, Field, NumberInput, Select, TextArea, TextInput } from '../../components/ui/Field'
import { fetchAdminProducts } from '../../lib/data'
import { requireClient, toAppError } from '../../lib/supabase'
import { productFormSchema } from '../../lib/validation'
import { slugify, formatPrice } from '../../lib/format'
import { categoryLabels } from '../../lib/products'
import type { ProductCategory, ProductWithInventory } from '../../types/domain'
import { productImageUrl, uploadProductImage } from '../../lib/storage'
import { logAudit } from '../lib/adminApi'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

type EditableProduct = {
  id?: string
  name: string
  sku: string
  slug: string
  category: ProductCategory
  price: number
  description: string
  compatibility: string
  totalSlots: number
  lowStockThreshold: number
  isBestSeller: boolean
  isFeatured: boolean
  isPublished: boolean
  sortOrder: number
  specsText: string
  thumbnailPath: string | null
}

function emptyProduct(): EditableProduct {
  return {
    name: '',
    sku: 'SG-SKN-',
    slug: '',
    category: 'samp_skins',
    price: 50000,
    description: '',
    compatibility: '',
    totalSlots: 10,
    lowStockThreshold: 3,
    isBestSeller: false,
    isFeatured: false,
    isPublished: true,
    sortOrder: 100,
    specsText: '',
    thumbnailPath: null,
  }
}

function toEditable(product: ProductWithInventory): EditableProduct {
  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    slug: product.slug,
    category: product.category,
    price: product.price,
    description: product.description,
    compatibility: product.compatibility,
    totalSlots: product.totalSlots,
    lowStockThreshold: product.lowStockThreshold,
    isBestSeller: product.isBestSeller,
    isFeatured: product.isFeatured,
    isPublished: product.isPublished,
    sortOrder: product.sortOrder,
    specsText: Object.entries(product.specs)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n'),
    thumbnailPath: product.thumbnailPath,
  }
}

function parseSpecs(text: string): Record<string, string> {
  const result: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const index = line.indexOf(':')
    if (index <= 0) continue
    const key = line.slice(0, index).trim()
    const value = line.slice(index + 1).trim()
    if (key && value) result[key] = value
  }
  return result
}

export function ProductsPage() {
  const { profile } = useAuth()
  const { notify } = useToast()
  const [products, setProducts] = useState<ProductWithInventory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<EditableProduct | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [filter, setFilter] = useState('')

  const load = useCallback(async () => {
    try {
      const rows = await fetchAdminProducts()
      setProducts(rows)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load products.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const term = filter.trim().toLowerCase()
    if (!term) return products
    return products.filter(
      (product) => product.name.toLowerCase().includes(term) || product.sku.toLowerCase().includes(term),
    )
  }, [products, filter])

  const save = async () => {
    if (!editing) return
    setFormError(null)
    const parsed = productFormSchema.safeParse({
      name: editing.name,
      sku: editing.sku.toUpperCase(),
      slug: editing.slug || slugify(editing.name),
      price: editing.price,
      totalSlots: editing.totalSlots,
      lowStockThreshold: editing.lowStockThreshold,
      description: editing.description,
    })
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Check the form.')
      return
    }
    setSaving(true)
    try {
      const client = requireClient()
      const payload = {
        name: editing.name.trim(),
        sku: editing.sku.trim().toUpperCase(),
        slug: editing.slug.trim(),
        category: editing.category,
        price: Math.round(editing.price),
        description: editing.description.trim(),
        specs: parseSpecs(editing.specsText),
        compatibility: editing.compatibility.trim(),
        thumbnail_path: editing.thumbnailPath,
        images: editing.thumbnailPath ? [editing.thumbnailPath] : [],
        total_slots: editing.totalSlots,
        low_stock_threshold: editing.lowStockThreshold,
        is_best_seller: editing.isBestSeller,
        is_featured: editing.isFeatured,
        is_published: editing.isPublished,
        sort_order: editing.sortOrder,
      }
      if (editing.id) {
        const { error: updateError } = await client.from('products').update(payload).eq('id', editing.id)
        if (updateError) throw toAppError(updateError)
        await logAudit({ action: 'product.update', entity: 'products', entityId: editing.id, detail: { sku: payload.sku } })
        notify('Product updated.', 'success')
      } else {
        const { data, error: insertError } = await client.from('products').insert(payload).select('id').single()
        if (insertError) throw toAppError(insertError)
        await logAudit({ action: 'product.create', entity: 'products', entityId: data?.id, detail: { sku: payload.sku } })
        notify('Product created with slots.', 'success')
      }
      setEditing(null)
      await load()
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not save the product.'
      setFormError(message)
      notify(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (product: ProductWithInventory) => {
    if (profile?.role !== 'owner') {
      notify('Only the owner can delete products.', 'error')
      return
    }
    if (!window.confirm(`Delete ${product.name}? Orders keep their records, but the listing disappears.`)) return
    setDeleting(product.id)
    try {
      const client = requireClient()
      const { error: deleteError } = await client.from('products').delete().eq('id', product.id)
      if (deleteError) throw toAppError(deleteError)
      await logAudit({ action: 'product.delete', entity: 'products', entityId: product.id, detail: { sku: product.sku } })
      notify('Product deleted.', 'success')
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not delete the product.', 'error')
    } finally {
      setDeleting(null)
    }
  }

  const handleImage = async (file: File | null) => {
    if (!file || !editing) return
    setUploading(true)
    try {
      const path = await uploadProductImage(file, editing.slug || slugify(editing.name) || 'draft')
      setEditing({ ...editing, thumbnailPath: path })
      notify('Image uploaded.', 'success')
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Upload failed.', 'error')
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Products"
        description="Listings, slots, and visibility. Adding a product seeds its slot rows automatically."
        action={
          <Button size="sm" icon={<Plus className="size-3.5" />} onClick={() => setEditing(emptyProduct())}>
            New product
          </Button>
        }
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <TextInput
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter by name or SKU"
          className="max-w-xs"
        />
        <p className="text-xs text-garage-400">{filtered.length} listings</p>
      </div>

      {loading ? (
        <Spinner label="Loading products" />
      ) : (
        <DataTable>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>Category</Th>
              <Th>Price</Th>
              <Th>Slots</Th>
              <Th>Status</Th>
              <Th>Flags</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => {
              const image = productImageUrl(product.thumbnailPath)
              return (
                <tr key={product.id} className="hover:bg-garage-900/60">
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center overflow-hidden border border-garage-700 bg-garage-850">
                        {image ? (
                          <img src={image} alt="" className="size-full object-cover" />
                        ) : (
                          <Package className="size-4 text-garage-500" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm text-offwhite">{product.name}</p>
                        <p className="font-mono text-[10px] text-garage-500">{product.sku}</p>
                      </div>
                    </div>
                  </Td>
                  <Td className="text-xs">{categoryLabels[product.category]}</Td>
                  <Td className="whitespace-nowrap font-mono text-xs">{formatPrice(product.price)}</Td>
                  <Td className="whitespace-nowrap font-mono text-xs">
                    {product.availableSlots} open
                    <span className="block text-[10px] text-garage-500">
                      {product.reservedSlots} held · {product.soldSlots} sold
                    </span>
                  </Td>
                  <Td>
                    <StatusPill status={product.status} />
                  </Td>
                  <Td>
                    <div className="flex gap-1">
                      {product.isFeatured ? <span className="bg-garage-800 px-1.5 py-0.5 text-[10px] text-amber">Featured</span> : null}
                      {product.isBestSeller ? <span className="bg-garage-800 px-1.5 py-0.5 text-[10px] text-orange">Best</span> : null}
                    </div>
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(toEditable(product))}
                        className="grid size-7 place-items-center border border-garage-600 text-garage-300 hover:text-offwhite"
                        aria-label={`Edit ${product.name}`}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      {profile?.role === 'owner' ? (
                        <button
                          type="button"
                          onClick={() => void remove(product)}
                          disabled={deleting === product.id}
                          className="grid size-7 place-items-center border border-garage-600 text-garage-400 hover:text-signal-red disabled:opacity-50"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </Td>
                </tr>
              )
            })}
          </tbody>
        </DataTable>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit product' : 'New product'}
        wide
      >
        {editing ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" required>
                <TextInput
                  value={editing.name}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      name: event.target.value,
                      slug: editing.id ? editing.slug : slugify(event.target.value),
                    })
                  }
                />
              </Field>
              <Field label="SKU" required hint="SG-XXX-000">
                <TextInput
                  value={editing.sku}
                  onChange={(event) => setEditing({ ...editing, sku: event.target.value.toUpperCase() })}
                  className="font-mono"
                />
              </Field>
              <Field label="Slug" required>
                <TextInput
                  value={editing.slug}
                  onChange={(event) => setEditing({ ...editing, slug: slugify(event.target.value) })}
                  className="font-mono"
                />
              </Field>
              <Field label="Category" required>
                <Select
                  value={editing.category}
                  onChange={(event) => setEditing({ ...editing, category: event.target.value as ProductCategory })}
                >
                  <option value="samp_skins">SA-MP Skins</option>
                  <option value="tools">Tools</option>
                  <option value="other">Other Things</option>
                </Select>
              </Field>
              <Field label="Price (IDR)" required>
                <NumberInput
                  value={editing.price}
                  min={0}
                  step={1000}
                  onChange={(event) => setEditing({ ...editing, price: Number(event.target.value) })}
                />
              </Field>
              <Field label="Sort order" hint="Lower comes first">
                <NumberInput
                  value={editing.sortOrder}
                  onChange={(event) => setEditing({ ...editing, sortOrder: Number(event.target.value) })}
                />
              </Field>
              <Field label="Total slots" required hint="0 means unlimited-free">
                <NumberInput
                  value={editing.totalSlots}
                  min={0}
                  onChange={(event) => setEditing({ ...editing, totalSlots: Number(event.target.value) })}
                />
              </Field>
              <Field label="Low stock threshold" required>
                <NumberInput
                  value={editing.lowStockThreshold}
                  min={0}
                  onChange={(event) => setEditing({ ...editing, lowStockThreshold: Number(event.target.value) })}
                />
              </Field>
            </div>

            <Field label="Description" required hint="One idea per paragraph">
              <TextArea
                value={editing.description}
                onChange={(event) => setEditing({ ...editing, description: event.target.value })}
                className="min-h-28"
              />
            </Field>

            <Field label="Compatibility" hint="Versions tested, dependencies">
              <TextInput
                value={editing.compatibility}
                onChange={(event) => setEditing({ ...editing, compatibility: event.target.value })}
              />
            </Field>

            <Field label="Specifications" hint="One per line, key: value">
              <TextArea
                value={editing.specsText}
                onChange={(event) => setEditing({ ...editing, specsText: event.target.value })}
                className="min-h-24 font-mono text-xs"
                placeholder={'polygons: 3.2k tris\ntexture: 512x512\nfiles: dff, txd, readme'}
              />
            </Field>

            <div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-[0.12em] text-garage-200">Thumbnail</p>
              <div className="flex items-center gap-3">
                <span className="grid size-20 place-items-center overflow-hidden border border-garage-600 bg-garage-850">
                  {editing.thumbnailPath ? (
                    <img src={productImageUrl(editing.thumbnailPath) ?? ''} alt="" className="size-full object-cover" />
                  ) : (
                    <ImagePlus className="size-5 text-garage-500" />
                  )}
                </span>
                <label className="cursor-pointer border border-garage-600 px-3 py-2 text-xs text-garage-200 hover:border-garage-500">
                  {uploading ? 'Uploading…' : 'Upload image'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(event) => void handleImage(event.target.files?.[0] ?? null)}
                  />
                </label>
                {editing.thumbnailPath ? (
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, thumbnailPath: null })}
                    className="text-xs text-garage-400 hover:text-signal-red"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <Checkbox
                checked={editing.isPublished}
                onChange={(next) => setEditing({ ...editing, isPublished: next })}
                label="Published"
                description="Visible in the store"
              />
              <Checkbox
                checked={editing.isFeatured}
                onChange={(next) => setEditing({ ...editing, isFeatured: next })}
                label="Featured"
                description="Homepage picks"
              />
              <Checkbox
                checked={editing.isBestSeller}
                onChange={(next) => setEditing({ ...editing, isBestSeller: next })}
                label="Best seller"
                description="Shows the badge"
              />
            </div>

            {formError ? <Alert tone="danger">{formError}</Alert> : null}

            <div className="flex justify-end gap-2 border-t border-garage-700 pt-3">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button onClick={() => void save()} loading={saving} icon={<Star className="size-3.5" />}>
                {editing.id ? 'Save changes' : 'Create product'}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
