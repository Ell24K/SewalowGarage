import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { FileText, MessageCircle, PackageSearch } from 'lucide-react'
import { supabase, toAppError } from '../lib/supabase'
import { Section, Alert, Spinner, EmptyState } from '../components/ui/Layout'
import { RequestStatusPill } from '../components/ui/Pill'
import { AnchorButton, LinkButton } from '../components/ui/Button'
import { formatDateTime, formatPrice } from '../lib/format'
import { useResolvedSettings } from '../context/SiteContext'
import type { RequestStatus } from '../types/domain'

interface StatusRow {
  request_code: string
  title: string
  status: RequestStatus
  estimated_days: number | null
  quoted_price: number | null
  quote_note: string | null
  components: Array<{ label: string; price: number; quantity: number }>
  updated_at: string
}

export default function RequestStatusPage() {
  const { code } = useParams<{ code: string }>()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const settings = useResolvedSettings()
  const [row, setRow] = useState<StatusRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    if (!code || !token) {
      setError('This link is missing its tracking token.')
      setLoading(false)
      return
    }
    void (async () => {
      try {
        if (!supabase) throw toAppError('Supabase is not configured.')
        const { data, error: queryError } = await supabase.rpc('buyer_request_status', {
          p_request_code: code,
          p_token: token,
        })
        if (queryError) throw toAppError(queryError)
        const first = Array.isArray(data) ? (data[0] as StatusRow | undefined) : undefined
        if (!active) return
        if (!first) {
          setError('No request matches that code and token.')
        } else {
          setRow({
            ...first,
            components: Array.isArray(first.components) ? first.components : [],
          })
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load the request.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [code, token])

  const componentsTotal = useMemo(
    () => (row?.components ?? []).reduce((sum, item) => sum + item.price * item.quantity, 0),
    [row],
  )

  if (loading) {
    return (
      <Section>
        <Spinner label="Loading request" />
      </Section>
    )
  }

  if (error || !row) {
    return (
      <Section>
        <EmptyState
          icon={<PackageSearch className="size-8" strokeWidth={1.5} />}
          title="Request not found"
          description={error ?? 'Open the link from your request confirmation.'}
          action={<LinkButton to="/track-request">Look up a request</LinkButton>}
        />
      </Section>
    )
  }

  return (
    <Section>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label-eyebrow mb-1">Custom request</p>
            <h1 className="font-display text-3xl tracking-tight">{row.request_code}</h1>
            <p className="mt-1 text-sm text-garage-300">{row.title}</p>
          </div>
          <RequestStatusPill status={row.status} />
        </div>

        {row.status === 'quoted' ? (
          <div className="mb-4">
            <Alert tone="warning" title="Quote ready">
              The admin sent a fixed quote. Open WhatsApp to accept, ask a question, or request a change.
            </Alert>
          </div>
        ) : null}

        <div className="border border-garage-700 bg-garage-900">
          <div className="flex items-center justify-between border-b border-garage-700 px-5 py-3">
            <p className="label-eyebrow">Status</p>
            <RequestStatusPill status={row.status} />
          </div>
          <dl className="divide-y divide-garage-800 px-5 text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-garage-400">Last update</dt>
              <dd className="text-garage-200">{formatDateTime(row.updated_at)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-garage-400">Fixed quote</dt>
              <dd className="font-display text-xl text-amber">{formatPrice(row.quoted_price)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-garage-400">Delivery estimate</dt>
              <dd className="text-garage-200">
                {row.estimated_days ? `${row.estimated_days} working days after approval` : 'Pending review'}
              </dd>
            </div>
          </dl>
          {row.quote_note ? (
            <div className="border-t border-garage-700 px-5 py-4">
              <p className="label-eyebrow mb-1">Note from the admin</p>
              <p className="text-sm leading-relaxed text-garage-200">{row.quote_note}</p>
            </div>
          ) : null}
        </div>

        <div className="mt-4 border border-garage-700 bg-garage-900">
          <div className="border-b border-garage-700 px-5 py-3">
            <p className="label-eyebrow">Components</p>
          </div>
          {row.components.length > 0 ? (
            <ul className="divide-y divide-garage-800">
              {row.components.map((item, index) => (
                <li key={`${item.label}-${index}`} className="flex items-center justify-between px-5 py-2.5 text-sm">
                  <span className="text-garage-200">
                    {item.label}
                    {item.quantity > 1 ? ` ×${item.quantity}` : ''}
                  </span>
                  <span className="font-mono text-xs text-garage-300">{formatPrice(item.price * item.quantity)}</span>
                </li>
              ))}
              <li className="flex items-center justify-between bg-garage-950 px-5 py-3">
                <span className="text-xs uppercase tracking-[0.12em] text-garage-400">Component estimate</span>
                <span className="font-display text-lg text-offwhite">{formatPrice(componentsTotal)}</span>
              </li>
            </ul>
          ) : (
            <p className="px-5 py-4 text-sm text-garage-300">No components were selected. The admin quotes by hand.</p>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <AnchorButton
            href={`https://wa.me/${settings.ownerWhatsapp}?text=${encodeURIComponent(
              `Hi, I would like to talk about my custom request ${row.request_code}.`,
            )}`}
            icon={<MessageCircle className="size-4" />}
          >
            Message the owner
          </AnchorButton>
          <LinkButton to="/custom-request" variant="secondary" icon={<FileText className="size-4" />}>
            New request
          </LinkButton>
        </div>

        <p className="mt-6 text-xs leading-relaxed text-garage-500">
          Keep this link private. It is the only way to see the request without an admin account.{' '}
          <Link to="/faq" className="text-amber hover:text-orange">
            Read how quotes work
          </Link>
          .
        </p>
      </div>
    </Section>
  )
}
