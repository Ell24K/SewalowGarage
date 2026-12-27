import { Link } from 'react-router-dom'
import { ArrowUpRight, Package, Sparkles } from 'lucide-react'
import type { ProductWithInventory } from '../../types/domain'
import { categoryLabels } from '../../lib/products'
import { formatPrice } from '../../lib/format'
import { productImageUrl } from '../../lib/storage'
import { StatusPill } from '../ui/Pill'

export function ProductCard({ product, compact = false }: { product: ProductWithInventory; compact?: boolean }) {
  const image = productImageUrl(product.thumbnailPath ?? product.images[0] ?? null)
  const soldOut = product.status === 'sold_out'
  const lowStock = product.status === 'low_stock'

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group relative flex flex-col border border-garage-700 bg-garage-900 transition-colors duration-150 hover:border-garage-500"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-garage-850">
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className={
              'size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ' +
              (soldOut ? 'opacity-40 grayscale' : '')
            }
          />
        ) : (
          <div className="grid size-full place-items-center text-garage-600">
            <Package className="size-8" strokeWidth={1.5} />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1">
          {product.isBestSeller ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-orange drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              <Sparkles className="size-2.5" />
              Best seller
            </span>
          ) : null}
          {soldOut ? (
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-signal-red drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              Sold out
            </span>
          ) : null}
        </div>

        <div className="absolute right-3 top-3 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="grid size-7 place-items-center bg-garage-950/90 text-offwhite">
            <ArrowUpRight className="size-3.5" />
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-garage-500">{product.sku}</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-garage-400">
            {categoryLabels[product.category]}
          </span>
        </div>

        <h3 className="mt-1.5 font-display text-xl leading-tight text-offwhite group-hover:text-amber">
          {product.name}
        </h3>

        {!compact ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-garage-300">{product.description}</p>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <p className="font-display text-lg text-amber">{formatPrice(product.price)}</p>
            <p className="mt-0.5 text-[11px] text-garage-500">
              {product.totalSlots > 0
                ? `${product.availableSlots} of ${product.totalSlots} slots open`
                : 'Unlimited slots'}
            </p>
          </div>
          <StatusPill status={lowStock ? 'low_stock' : product.status} />
        </div>
      </div>
    </Link>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="border border-garage-700 bg-garage-900">
      <div className="aspect-[4/3] animate-pulse bg-garage-850" />
      <div className="space-y-2 p-4">
        <div className="h-2.5 w-24 animate-pulse bg-garage-800" />
        <div className="h-5 w-2/3 animate-pulse bg-garage-800" />
        <div className="h-2.5 w-full animate-pulse bg-garage-800" />
        <div className="flex justify-between pt-3">
          <div className="h-4 w-20 animate-pulse bg-garage-800" />
          <div className="h-4 w-16 animate-pulse bg-garage-800" />
        </div>
      </div>
    </div>
  )
}
