import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Eye, EyeOff, Star, Trash2 } from 'lucide-react'
import { PageHeader } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Field'
import { requireClient, toAppError } from '../../lib/supabase'
import { logAudit } from '../lib/adminApi'
import type { Review } from '../../types/domain'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

interface ReviewRow extends Review {
  productName: string | null
}

export function ReviewsPage() {  const { profile } = useAuth()
  const { notify } = useToast()
  const [reviews, setReviews] = useState<ReviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'pending' | 'published' | 'hidden'>('pending')
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const client = requireClient()
      const { data, error: queryError } = await client
        .from('reviews')
        .select('*, products ( name )')
        .order('created_at', { ascending: false })
        .limit(200)
      if (queryError) throw toAppError(queryError)
      const rows = (data ?? []).map((row) => {
        const record = row as typeof row & { products: { name: string } | null }
        return {
          id: record.id,
          productId: record.product_id,
          authorName: record.author_name,
          rating: record.rating,
          body: record.body,
          status: record.status,
          isFeatured: record.is_featured,
          createdAt: record.created_at,
          productName: record.products?.name ?? null,
        }
      })
      setReviews(rows)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load reviews.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(
    () => reviews.filter((review) => filter === 'all' || review.status === filter),
    [reviews, filter],
  )

  const update = async (review: ReviewRow, patch: { status?: Review['status']; isFeatured?: boolean }) => {
    setBusyId(review.id)
    try {
      const client = requireClient()
      const { error: updateError } = await client
        .from('reviews')
        .update({
          ...(patch.status ? { status: patch.status } : {}),
          ...(patch.isFeatured === undefined ? {} : { is_featured: patch.isFeatured }),
          reviewed_by: profile?.id ?? null,
        })
        .eq('id', review.id)
      if (updateError) throw toAppError(updateError)
      await logAudit({ action: 'review.update', entity: 'reviews', entityId: review.id, detail: patch })
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not update the review.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (review: ReviewRow) => {
    if (profile?.role !== 'owner') {
      notify('Only the owner can delete reviews.', 'error')
      return
    }
    if (!window.confirm('Delete this review permanently?')) return
    setBusyId(review.id)
    try {
      const client = requireClient()
      const { error: deleteError } = await client.from('reviews').delete().eq('id', review.id)
      if (deleteError) throw toAppError(deleteError)
      await logAudit({ action: 'review.delete', entity: 'reviews', entityId: review.id })
      notify('Review deleted.', 'success')
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not delete the review.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Read before publishing. Published reviews appear on the homepage and product pages."
        action={
          <Select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} className="w-auto">
            <option value="pending">Pending</option>
            <option value="published">Published</option>
            <option value="hidden">Hidden</option>
            <option value="all">All</option>
          </Select>
        }
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      {loading ? (
        <Spinner label="Loading reviews" />
      ) : (
        <div className="space-y-3">
          {filtered.map((review) => (
            <div key={review.id} className="border border-garage-700 bg-garage-900 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-offwhite">{review.authorName}</span>
                    <span className="flex items-center gap-0.5 text-amber">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={index}
                          className="size-3"
                          strokeWidth={1.5}
                          fill={index < review.rating ? 'currentColor' : 'none'}
                        />
                      ))}
                    </span>
                    {review.isFeatured ? (
                      <span className="bg-orange/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-orange">
                        Featured
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-garage-500">
                    {review.productName ?? 'General'} · {formatDateTime(review.createdAt)} · {review.status}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {review.status !== 'published' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busyId === review.id}
                      icon={<Check className="size-3.5" />}
                      onClick={() => void update(review, { status: 'published' })}
                    >
                      Publish
                    </Button>
                  ) : null}
                  {review.status !== 'hidden' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<EyeOff className="size-3.5" />}
                      onClick={() => void update(review, { status: 'hidden' })}
                    >
                      Hide
                    </Button>
                  ) : null}
                  {review.status === 'hidden' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Eye className="size-3.5" />}
                      onClick={() => void update(review, { status: 'pending' })}
                    >
                      Restore
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void update(review, { isFeatured: !review.isFeatured })}
                  >
                    {review.isFeatured ? 'Unfeature' : 'Feature'}
                  </Button>
                  {profile?.role === 'owner' ? (
                    <Button
                      size="sm"
                      variant="danger"
                      icon={<Trash2 className="size-3.5" />}
                      onClick={() => void remove(review)}
                    >
                      Delete
                    </Button>
                  ) : null}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-garage-200">{review.body}</p>
            </div>
          ))}
          {filtered.length === 0 ? (
            <div className="border border-dashed border-garage-700 px-4 py-10 text-center text-sm text-garage-300">
              No reviews in this bucket.
            </div>
          ) : null}
        </div>
      )}
    </>
  )
}

