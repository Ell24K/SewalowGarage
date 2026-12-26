import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Star, CheckCircle2, MessageSquarePlus } from 'lucide-react'
import { fetchCatalog, fetchReviews } from '../lib/data'
import { submitReview } from '../lib/checkout'
import { reviewSchema } from '../lib/validation'
import type { ProductWithInventory, Review } from '../types/domain'
import { Section, Alert, Spinner, EmptyState } from '../components/ui/Layout'
import { Button } from '../components/ui/Button'
import { Field, Select, TextArea, TextInput } from '../components/ui/Field'
import { formatDate, cn } from '../lib/format'
import { useToast } from '../context/ToastContext'

export default function ReviewsPage() {
  const { notify } = useToast()
  const [reviews, setReviews] = useState<Review[]>([])
  const [products, setProducts] = useState<ProductWithInventory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [authorName, setAuthorName] = useState('')
  const [rating, setRating] = useState(5)
  const [body, setBody] = useState('')
  const [productId, setProductId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const [reviewRows, catalog] = await Promise.all([fetchReviews({ limit: 60 }), fetchCatalog()])
        if (!active) return
        setReviews(reviewRows)
        setProducts(catalog)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load reviews.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const productNames = useMemo(() => {
    const map = new Map<string, string>()
    for (const product of products) map.set(product.id, product.name)
    return map
  }, [products])

  const average = reviews.length
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : '—'

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError(null)
    const parsed = reviewSchema.safeParse({ authorName, rating, body })
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Check the form.')
      return
    }
    setSubmitting(true)
    try {
      await submitReview({
        productId: productId || null,
        authorName: parsed.data.authorName,
        rating: parsed.data.rating,
        body: parsed.data.body,
      })
      setSubmitted(true)
      setAuthorName('')
      setBody('')
      setRating(5)
      setProductId('')
      notify('Review sent. An admin reads it before it is published.', 'success')
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not send the review.'
      setFormError(message)
      notify(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <section className="border-b border-garage-700">
        <div className="mx-auto w-full max-w-[1180px] px-5 py-12 sm:px-8 lg:px-12">
          <p className="label-eyebrow mb-2">Reviews</p>
          <h1 className="max-w-2xl text-4xl sm:text-5xl">What buyers said after delivery.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-garage-300">
            Reviews appear here after an admin reads them. Ratings are tied to a product, not to the store as a whole.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <span className="font-display text-4xl text-amber">{average}</span>
            <div>
              <div className="flex gap-0.5 text-amber">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className="size-4"
                    strokeWidth={1.5}
                    fill={index < Number(average) ? 'currentColor' : 'none'}
                  />
                ))}
              </div>
              <p className="mt-0.5 text-xs text-garage-400">{reviews.length} published reviews</p>
            </div>
          </div>
        </div>
      </section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            {error ? <Alert tone="danger">{error}</Alert> : null}
            {loading ? <Spinner label="Loading reviews" /> : null}

            {!loading && !error && reviews.length === 0 ? (
              <EmptyState title="No published reviews yet" description="Reviews appear here once an admin approves them." />
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              {reviews.map((review) => (
                <figure key={review.id} className="flex flex-col border border-garage-700 bg-garage-900 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-amber">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={index}
                          className="size-3.5"
                          strokeWidth={1.5}
                          fill={index < review.rating ? 'currentColor' : 'none'}
                        />
                      ))}
                    </div>
                    {review.productId ? (
                      <Link
                        to="/store"
                        className="max-w-[140px] truncate font-mono text-[10px] uppercase tracking-[0.1em] text-garage-500 hover:text-amber"
                      >
                        {productNames.get(review.productId) ?? 'Product'}
                      </Link>
                    ) : null}
                  </div>
                  <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-garage-200">{review.body}</blockquote>
                  <figcaption className="mt-4 flex items-center justify-between border-t border-garage-800 pt-3">
                    <span className="text-sm text-offwhite">{review.authorName}</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-garage-500">
                      {formatDate(review.createdAt)}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <aside className="lg:sticky lg:top-20 lg:self-start">
            <div className="border border-garage-700 bg-garage-900">
              <div className="flex items-center gap-2 border-b border-garage-700 px-4 py-3">
                <MessageSquarePlus className="size-4 text-orange" />
                <p className="text-sm text-offwhite">Leave a review</p>
              </div>
              {submitted ? (
                <div className="p-5">
                  <CheckCircle2 className="size-6 text-signal-green" />
                  <p className="mt-2 text-sm text-offwhite">Review received</p>
                  <p className="mt-1 text-xs leading-relaxed text-garage-300">
                    An admin reads every review before it goes live. That usually happens the same day.
                  </p>
                  <Button variant="secondary" size="sm" className="mt-4" onClick={() => setSubmitted(false)}>
                    Write another
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3 p-5">
                  <Field label="Your name" required>
                    <TextInput value={authorName} onChange={(event) => setAuthorName(event.target.value)} maxLength={40} />
                  </Field>
                  <Field label="Product" hint="Optional">
                    <Select value={productId} onChange={(event) => setProductId(event.target.value)}>
                      <option value="">General review</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <div>
                    <p className="mb-1.5 text-xs font-medium uppercase tracking-[0.12em] text-garage-200">Rating</p>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setRating(value)}
                          className={cn(
                            'grid size-9 place-items-center border',
                            value <= rating ? 'border-amber text-amber' : 'border-garage-600 text-garage-500',
                          )}
                          aria-label={`${value} star${value > 1 ? 's' : ''}`}
                        >
                          <Star className="size-4" strokeWidth={1.5} fill={value <= rating ? 'currentColor' : 'none'} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <Field label="Review" required hint={`${body.length}/1000`}>
                    <TextArea
                      value={body}
                      onChange={(event) => setBody(event.target.value)}
                      placeholder="What did you install it on, and how did it hold up?"
                      maxLength={1000}
                    />
                  </Field>
                  {formError ? <Alert tone="danger">{formError}</Alert> : null}
                  <Button type="submit" className="w-full" loading={submitting}>
                    Send for review
                  </Button>
                  <p className="text-[11px] leading-relaxed text-garage-500">
                    Reviews are not edited. Anything that looks like a fake order is hidden.
                  </p>
                </form>
              )}
            </div>
          </aside>
        </div>
      </Section>
    </>
  )
}
