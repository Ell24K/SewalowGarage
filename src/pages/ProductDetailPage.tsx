import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Info,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  Star,
  Truck,
  MessageCircle,
} from 'lucide-react'
import { fetchProductBySlug, fetchReviews } from '../lib/data'
import type { ProductWithInventory, Review, OrderResult } from '../types/domain'
import { Button, LinkButton, AnchorButton } from '../components/ui/Button'
import { Section, Alert, Spinner, EmptyState } from '../components/ui/Layout'
import { StatusPill } from '../components/ui/Pill'
import { Field, TextArea, TextInput } from '../components/ui/Field'
import { categoryLabels } from '../lib/products'
import { cn, formatPrice, formatDate } from '../lib/format'
import { productImageUrl } from '../lib/storage'
import { createOrder } from '../lib/checkout'
import { createOrderSchema } from '../lib/validation'
import { useResolvedSettings } from '../context/SiteContext'
import { useToast } from '../context/ToastContext'
import { isValidPhone, displayPhone } from '../lib/phone'

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const settings = useResolvedSettings()
  const { notify } = useToast()

  const [product, setProduct] = useState<ProductWithInventory | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [activeImage, setActiveImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [buyerName, setBuyerName] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<OrderResult | null>(null)

  useEffect(() => {
    let active = true
    if (!slug) return
    setLoading(true)
    void (async () => {
      try {
        const row = await fetchProductBySlug(slug)
        if (!active) return
        setProduct(row)
        if (row) {
          const reviewRows = await fetchReviews({ productId: row.id, limit: 6 })
          if (active) setReviews(reviewRows)
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load that product.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [slug])

  useEffect(() => {
    setActiveImage(0)
    setQuantity(1)
    setResult(null)
  }, [slug])

  const images = useMemo(() => {
    if (!product) return []
    const list = product.images.length > 0 ? product.images : product.thumbnailPath ? [product.thumbnailPath] : []
    return list.map((path) => productImageUrl(path)).filter((url): url is string => Boolean(url))
  }, [product])

  const maxQuantity = product ? Math.max(1, Math.min(10, product.availableSlots)) : 1
  const total = product ? product.price * quantity : 0
  const canBuy = product ? product.status !== 'sold_out' && product.status !== 'hidden' && settings.shopOpen : false

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!product) return
    setFormError(null)

    const parsed = createOrderSchema.safeParse({ buyerName, buyerWhatsapp: buyerPhone, quantity, note })
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Check the form.')
      return
    }

    setSubmitting(true)
    try {
      const response = await createOrder({
        productId: product.id,
        quantity,
        buyerName: parsed.data.buyerName,
        buyerWhatsapp: parsed.data.buyerWhatsapp,
        buyerNote: parsed.data.note,
        productName: product.name,
        productPrice: product.price,
      })
      setResult(response)
      notify('Order created. Slots are reserved for you.', 'success')
      const refreshed = await fetchProductBySlug(product.slug)
      if (refreshed) setProduct(refreshed)
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not create the order.'
      setFormError(message)
      notify(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Section>
        <Spinner label="Loading product" />
      </Section>
    )
  }

  if (error) {
    return (
      <Section>
        <Alert tone="danger" title="Product unavailable">
          {error}
        </Alert>
        <div className="mt-6">
          <LinkButton to="/store" variant="secondary" icon={<ArrowLeft className="size-4" />}>
            Back to store
          </LinkButton>
        </div>
      </Section>
    )
  }

  if (!product) {
    return (
      <Section>
        <EmptyState
          icon={<Package className="size-8" strokeWidth={1.5} />}
          title="That product is not listed"
          description="The listing may have been retired, or the link is wrong. The store shows everything currently for sale."
          action={<LinkButton to="/store">Browse the store</LinkButton>}
        />
      </Section>
    )
  }

  const specs = Object.entries(product.specs)
  const ratingLabel =
    product.ratingAverage === null ? 'No ratings yet' : `${product.ratingAverage.toFixed(1)} from ${product.ratingCount} reviews`

  return (
    <>
      <div className="border-b border-garage-700">
        <div className="mx-auto flex w-full max-w-[1180px] items-center gap-2 px-5 py-3 text-xs text-garage-400 sm:px-8 lg:px-12">
          <Link to="/store" className="hover:text-offwhite">
            Store
          </Link>
          <span className="text-garage-600">/</span>
          <Link to={`/store?category=${product.category}`} className="hover:text-offwhite">
            {categoryLabels[product.category]}
          </Link>
          <span className="text-garage-600">/</span>
          <span className="truncate text-garage-200">{product.name}</span>
        </div>
      </div>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="border border-garage-700 bg-garage-900">
              <div className="relative aspect-[4/3] bg-garage-850">
                {images.length > 0 ? (
                  <img
                    src={images[activeImage] ?? images[0]}
                    alt={product.name}
                    className={cn(
                      'size-full object-cover',
                      product.status === 'sold_out' ? 'opacity-60 grayscale' : '',
                    )}
                  />
                ) : (
                  <div className="grid size-full place-items-center text-garage-600">
                    <Package className="size-12" strokeWidth={1.25} />
                  </div>
                )}
                {product.isBestSeller ? (
                  <span className="absolute left-3 top-3 bg-orange px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-garage-950">
                    Best seller
                  </span>
                ) : null}
              </div>
              {images.length > 1 ? (
                <div className="flex gap-2 border-t border-garage-700 p-2">
                  {images.map((image, index) => (
                    <button
                      key={image}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      className={cn(
                        'size-16 overflow-hidden border',
                        index === activeImage ? 'border-orange' : 'border-garage-700 opacity-70 hover:opacity-100',
                      )}
                    >
                      <img src={image} alt="" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="mt-8">
              <h2 className="mb-3 font-display text-2xl">What you get</h2>
              <div className="space-y-3 text-sm leading-relaxed text-garage-200">
                {product.description.split('\n').filter(Boolean).map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </div>

            {specs.length > 0 ? (
              <div className="mt-8 border border-garage-700">
                <div className="border-b border-garage-700 px-4 py-3">
                  <p className="label-eyebrow">Specifications</p>
                </div>
                <dl className="divide-y divide-garage-800">
                  {specs.map(([key, value]) => (
                    <div key={key} className="grid grid-cols-[130px_1fr] gap-4 px-4 py-2.5">
                      <dt className="text-xs uppercase tracking-[0.1em] text-garage-500">
                        {key.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase())}
                      </dt>
                      <dd className="font-mono text-xs text-garage-200">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}

            {product.compatibility ? (
              <div className="mt-6 flex gap-3 border border-garage-700 bg-garage-900 p-4">
                <Info className="mt-0.5 size-4 shrink-0 text-amber" />
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-garage-400">Compatibility</p>
                  <p className="mt-1 text-sm leading-relaxed text-garage-200">{product.compatibility}</p>
                </div>
              </div>
            ) : null}

            <div className="mt-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-2xl">Reviews</h2>
                <span className="text-xs text-garage-400">{ratingLabel}</span>
              </div>
              {reviews.length > 0 ? (
                <div className="divide-y divide-garage-800 border-y border-garage-700">
                  {reviews.map((review) => (
                    <div key={review.id} className="py-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-offwhite">{review.authorName}</span>
                        <div className="flex items-center gap-0.5 text-amber">
                          {Array.from({ length: 5 }).map((_, index) => (
                            <Star
                              key={index}
                              className="size-3"
                              strokeWidth={1.5}
                              fill={index < review.rating ? 'currentColor' : 'none'}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-garage-300">{review.body}</p>
                      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-garage-600">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="border border-dashed border-garage-700 px-4 py-6 text-sm text-garage-300">
                  No published reviews for this product yet.
                </p>
              )}
            </div>
          </div>

          <div className="lg:sticky lg:top-20 lg:self-start">
            <div className="border border-garage-700 bg-garage-900">
              <div className="hazard-rule" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-garage-500">{product.sku}</p>
                    <h1 className="mt-1 font-display text-3xl leading-tight">{product.name}</h1>
                  </div>
                  <StatusPill status={product.status} />
                </div>

                <p className="mt-4 font-display text-4xl text-amber">{formatPrice(product.price)}</p>
                <p className="mt-1 text-xs text-garage-400">
                  {product.isBestSeller ? 'Best seller · ' : ''}
                  {product.salesCount} sold
                </p>

                <div className="mt-5 grid grid-cols-3 divide-x divide-garage-800 border-y border-garage-800">
                  <div className="py-3 pr-2">
                    <p className="label-eyebrow">Slots open</p>
                    <p className="mt-0.5 font-display text-xl text-offwhite">{product.availableSlots}</p>
                  </div>
                  <div className="px-2 py-3">
                    <p className="label-eyebrow">Sold</p>
                    <p className="mt-0.5 font-display text-xl text-offwhite">{product.soldSlots}</p>
                  </div>
                  <div className="py-3 pl-2">
                    <p className="label-eyebrow">Total</p>
                    <p className="mt-0.5 font-display text-xl text-offwhite">{product.totalSlots}</p>
                  </div>
                </div>

                {product.status === 'low_stock' ? (
                  <div className="mt-4">
                    <Alert tone="warning">
                      Only {product.availableSlots} {product.availableSlots === 1 ? 'slot' : 'slots'} left. Slots are
                      reserved when an order is created and released if payment is not confirmed in time.
                    </Alert>
                  </div>
                ) : null}

                {!settings.shopOpen ? (
                  <div className="mt-4">
                    <Alert tone="warning" title="Shop closed">
                      The garage is not taking new orders right now. WhatsApp is still open for questions.
                    </Alert>
                  </div>
                ) : null}

                {result ? (
                  <div className="mt-4 space-y-3">
                    <Alert tone="success" title={`Order ${result.orderCode} created`}>
                      Slots are reserved. Send the total of {formatPrice(result.totalPrice)} and upload the receipt on
                      the order page before the countdown ends.
                    </Alert>
                    <div className="grid gap-2">
                      <LinkButton to={`/order/${result.orderCode}`} size="lg">
                        Open order page
                      </LinkButton>
                      <AnchorButton
                        href={result.whatsappUrl}
                        variant="secondary"
                        icon={<MessageCircle className="size-4" />}
                      >
                        Send order to {result.routeTarget === 'owner' ? 'owner' : 'admin'}
                      </AnchorButton>
                    </div>
                    <p className="text-[11px] leading-relaxed text-garage-500">
                      Routed to {result.routeTarget === 'owner' ? settings.ownerName : settings.adminName}. Save the
                      order code: {result.orderCode}.
                    </p>
                  </div>
                ) : (
                  <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.12em] text-garage-200">Quantity</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                          disabled={quantity <= 1 || !canBuy}
                          className="grid size-10 place-items-center border border-garage-600 text-garage-200 disabled:opacity-40"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="w-12 text-center font-mono text-lg">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity((prev) => Math.min(maxQuantity, prev + 1))}
                          disabled={quantity >= maxQuantity || !canBuy}
                          className="grid size-10 place-items-center border border-garage-600 text-garage-200 disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="size-3.5" />
                        </button>
                        <span className="ml-2 text-xs text-garage-500">
                          {product.availableSlots} open
                        </span>
                      </div>
                    </div>

                    <Field label="Your name" required htmlFor="buyer-name">
                      <TextInput
                        id="buyer-name"
                        value={buyerName}
                        onChange={(event) => setBuyerName(event.target.value)}
                        placeholder="Name on the order"
                        autoComplete="name"
                        disabled={!canBuy}
                      />
                    </Field>

                    <Field
                      label="WhatsApp number"
                      required
                      hint="Used for delivery"
                      htmlFor="buyer-phone"
                      error={buyerPhone && !isValidPhone(buyerPhone) ? 'Use a full number, e.g. 6281234567890' : null}
                    >
                      <TextInput
                        id="buyer-phone"
                        value={buyerPhone}
                        onChange={(event) => setBuyerPhone(event.target.value)}
                        placeholder="6281234567890"
                        inputMode="tel"
                        autoComplete="tel"
                        disabled={!canBuy}
                      />
                    </Field>

                    <div>
                      <label htmlFor="buyer-note" className="text-xs font-medium uppercase tracking-[0.12em] text-garage-200">
                        Note <span className="text-garage-500">(optional)</span>
                      </label>
                      <TextArea
                        id="buyer-note"
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        placeholder="Server name, custom request details, or anything the admin should know."
                        className="mt-1.5 min-h-20"
                        disabled={!canBuy}
                        maxLength={500}
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-garage-800 pt-3">
                      <span className="text-xs uppercase tracking-[0.12em] text-garage-400">Total</span>
                      <span className="font-display text-2xl text-amber">{formatPrice(total)}</span>
                    </div>

                    {formError ? <Alert tone="danger">{formError}</Alert> : null}

                    <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={!canBuy}>
                      {product.status === 'sold_out' ? 'Sold out' : 'Reserve slots'}
                    </Button>

                    <p className="text-[11px] leading-relaxed text-garage-500">
                      Reserving holds the slots while you pay. Payment is confirmed by an admin, not automatically.
                    </p>
                  </form>
                )}
              </div>
            </div>

            <div className="mt-3 grid gap-2">
              {[
                { icon: ShieldCheck, text: 'Files checked on a live SA-MP server before listing.' },
                { icon: Truck, text: 'Delivery over WhatsApp once payment is confirmed.' },
                { icon: Check, text: 'Setup notes included with every product.' },
              ].map((item) => (
                <div key={item.text} className="flex items-start gap-2.5 border border-garage-800 bg-garage-900/50 px-3 py-2.5">
                  <item.icon className="mt-0.5 size-3.5 shrink-0 text-garage-400" />
                  <span className="text-xs leading-relaxed text-garage-300">{item.text}</span>
                </div>
              ))}
            </div>

            {settings.ownerWhatsapp ? (
              <div className="mt-3 border border-garage-800 px-3 py-3">
                <p className="text-xs text-garage-400">Questions before buying?</p>
                <a
                  href={`https://wa.me/${settings.ownerWhatsapp}?text=${encodeURIComponent(`Hi, I have a question about ${product.name} (${product.sku}).`)}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-1 inline-flex items-center gap-1.5 text-sm text-amber hover:text-orange"
                >
                  <MessageCircle className="size-3.5" />
                  Ask {settings.ownerName} · {displayPhone(settings.ownerWhatsapp)}
                </a>
              </div>
            ) : null}
          </div>
        </div>

        <details className="mt-10 border border-garage-700 bg-garage-900">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm text-offwhite">
            License and delivery
            <ChevronDown className="size-4 text-garage-500" />
          </summary>
          <div className="border-t border-garage-700 px-4 py-4 text-sm leading-relaxed text-garage-300">
            <p>
              Each purchase covers one server unless the listing says otherwise. Files arrive over WhatsApp with a
              readme covering installation, model IDs, and texture settings. Do not reupload or resell them.
            </p>
            <p className="mt-2">
              Broken files are replaced within 48 hours of delivery. Small fixes are free for seven days. Terms are
              listed in full on the <Link to="/terms" className="text-amber hover:text-orange">terms page</Link>.
            </p>
          </div>
        </details>
      </Section>
    </>
  )
}
