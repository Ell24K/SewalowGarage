import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Filter, PackageSearch, Search, SlidersHorizontal, X } from 'lucide-react'
import { fetchCatalog, fetchStoreCategories } from '../lib/data'
import type { ProductCategory, ProductWithInventory, StoreCategory } from '../types/domain'
import { ProductCard, ProductCardSkeleton } from '../components/shop/ProductCard'
import { Section, Alert, EmptyState } from '../components/ui/Layout'
import { Select, TextInput } from '../components/ui/Field'
import { Button } from '../components/ui/Button'
import { categoryLabels } from '../lib/products'
import { cn } from '../lib/format'

type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'popular' | 'name'
type AvailabilityFilter = 'all' | 'in_stock' | 'best_seller'

const defaultCategories: Array<{ value: 'all' | ProductCategory; label: string }> = [
  { value: 'all', label: 'All categories' },
  { value: 'samp_skins', label: categoryLabels.samp_skins },
  { value: 'tools', label: categoryLabels.tools },
  { value: 'other', label: categoryLabels.other },
]

export default function StorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState<ProductWithInventory[]>([])
  const [storeCategories, setStoreCategories] = useState<StoreCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('newest')
  const [availability, setAvailability] = useState<AvailabilityFilter>('all')
  const [showFilters, setShowFilters] = useState(false)

  const categories = useMemo(() => {
    if (storeCategories.length === 0) return defaultCategories
    return [
      { value: 'all' as const, label: 'All categories' },
      ...storeCategories.filter((c) => c.isActive).map((c) => ({ value: c.slug, label: c.label })),
    ]
  }, [storeCategories])

  const categoryParam = (searchParams.get('category') ?? 'all') as 'all' | ProductCategory
  const category =
    categoryParam === 'all' || categories.some((c) => c.value === categoryParam) ? categoryParam : 'all'

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const [rows, catRows] = await Promise.all([fetchCatalog(), fetchStoreCategories()])
        if (!active) return
        setProducts(rows)
        setStoreCategories(catRows)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load products.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const setCategory = (value: 'all' | ProductCategory) => {
    const next = new URLSearchParams(searchParams)
    if (value === 'all') next.delete('category')
    else next.set('category', value)
    setSearchParams(next, { replace: true })
  }

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    let rows = products.filter((product) => product.status !== 'hidden' && product.status !== 'sold_out')

    if (category !== 'all') {
      rows = rows.filter((product) => product.category === category)
    }
    if (term) {
      rows = rows.filter(
        (product) =>
          product.name.toLowerCase().includes(term) ||
          product.sku.toLowerCase().includes(term) ||
          product.description.toLowerCase().includes(term),
      )
    }
    if (availability === 'in_stock') {
      rows = rows.filter((product) => product.availableSlots > 0)
    }
    if (availability === 'best_seller') {
      rows = rows.filter((product) => product.isBestSeller)
    }

    const sorted = [...rows]
    switch (sort) {
      case 'price_asc':
        sorted.sort((a, b) => a.price - b.price)
        break
      case 'price_desc':
        sorted.sort((a, b) => b.price - a.price)
        break
      case 'popular':
        sorted.sort((a, b) => b.salesCount - a.salesCount || b.soldSlots - a.soldSlots)
        break
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name))
        break
      case 'newest':
      default:
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        break
    }
    return sorted
  }, [products, category, query, availability, sort])

  const activeFilters = (category !== 'all' ? 1 : 0) + (availability !== 'all' ? 1 : 0) + (query ? 1 : 0)

  return (
    <>
      <section className="border-b border-garage-700">
        <div className="mx-auto w-full max-w-[1180px] px-5 py-12 sm:px-8 lg:px-12">
          <p className="label-eyebrow mb-2">Store</p>
          <h1 className="max-w-2xl text-4xl sm:text-5xl">Skins, tools, and the odd jobs in between.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-garage-300">
            Listings show live slot counts. A product stays visible while it has open slots, and it leaves the shelf
            once the last one is claimed.
          </p>
        </div>
      </section>

      <Section>
        <div className="mb-6 flex flex-col gap-3 border border-garage-700 bg-garage-900 p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-garage-500" />
            <TextInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or SKU"
              className="border-transparent bg-garage-950 pl-9"
              aria-label="Search products"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-garage-500 hover:text-offwhite"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              icon={<Filter className="size-3.5" />}
              onClick={() => setShowFilters((prev) => !prev)}
              className="lg:hidden"
            >
              Filters{activeFilters > 0 ? ` (${activeFilters})` : ''}
            </Button>
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="w-auto border-transparent bg-garage-950"
              aria-label="Sort products"
            >
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="popular">Best sellers</option>
              <option value="name">Name A–Z</option>
            </Select>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
          <aside className={cn('space-y-6', showFilters ? 'block' : 'hidden lg:block')}>
            <div>
              <p className="label-eyebrow mb-3 flex items-center gap-2">
                <SlidersHorizontal className="size-3" /> Category
              </p>
              <div className="space-y-0.5">
                {categories.map((item) => {
                  const count =
                    item.value === 'all'
                      ? products.filter((product) => product.status !== 'sold_out').length
                      : products.filter((product) => product.category === item.value && product.status !== 'sold_out')
                          .length
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setCategory(item.value)}
                      className={cn(
                        'flex w-full items-center justify-between px-2 py-2 text-left text-sm transition-colors',
                        category === item.value
                          ? 'bg-garage-800 text-offwhite'
                          : 'text-garage-300 hover:bg-garage-900 hover:text-offwhite',
                      )}
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[10px] text-garage-500">{count}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="label-eyebrow mb-3">Availability</p>
              <div className="space-y-0.5">
                {(
                  [
                    { value: 'all', label: 'Everything listed' },
                    { value: 'in_stock', label: 'Slots open' },
                    { value: 'best_seller', label: 'Best sellers' },
                  ] as Array<{ value: AvailabilityFilter; label: string }>
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setAvailability(item.value)}
                    className={cn(
                      'flex w-full items-center justify-between px-2 py-2 text-left text-sm transition-colors',
                      availability === item.value
                        ? 'bg-garage-800 text-offwhite'
                        : 'text-garage-300 hover:bg-garage-900 hover:text-offwhite',
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {activeFilters > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setCategory('all')
                  setAvailability('all')
                  setQuery('')
                }}
                className="flex items-center gap-1.5 text-xs text-amber hover:text-orange"
              >
                <X className="size-3.5" /> Clear filters
              </button>
            ) : null}
          </aside>

          <div>
            <div className="mb-4 flex items-baseline justify-between">
              <p className="text-sm text-garage-300">
                {loading ? 'Loading listings' : `${filtered.length} ${filtered.length === 1 ? 'listing' : 'listings'}`}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-garage-600">
                Sold-out items are hidden
              </p>
            </div>

            {error ? (
              <Alert tone="danger" title="Could not load the catalog">
                {error}
              </Alert>
            ) : null}

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {loading ? [0, 1, 2, 3, 4, 5].map((key) => <ProductCardSkeleton key={key} />) : null}
              {!loading && !error
                ? filtered.map((product) => <ProductCard key={product.id} product={product} />)
                : null}
            </div>

            {!loading && !error && filtered.length === 0 ? (
              <EmptyState
                icon={<PackageSearch className="size-8" strokeWidth={1.5} />}
                title="Nothing matches that filter"
                description="Try a different search term, or clear the filters to see every listing with an open slot."
              />
            ) : null}
          </div>
        </div>
      </Section>
    </>
  )
}
