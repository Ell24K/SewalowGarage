import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, ExternalLink, MessageSquare, Search, Send, X } from 'lucide-react'
import { PageHeader, DataTable, Th, Td } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { RequestStatusPill } from '../../components/ui/Pill'
import { Button } from '../../components/ui/Button'
import { Field, NumberInput, Select, TextArea, TextInput } from '../../components/ui/Field'
import { requireClient, toAppError } from '../../lib/supabase'
import { quoteRequest, updateRequestStatus } from '../lib/adminApi'
import type { RequestStatus } from '../../types/domain'
import { formatDateTime, formatPrice, relativeTime } from '../../lib/format'
import { displayPhone } from '../../lib/phone'
import { REFERENCE_BUCKET, signedUrl } from '../../lib/storage'
import { useToast } from '../../context/ToastContext'

interface RequestRow {
  id: string
  request_code: string
  kind: 'from_zero' | 'modify'
  base_product_name: string | null
  title: string
  description: string
  reference_files: string[]
  status: RequestStatus
  estimated_days: number | null
  quoted_price: number | null
  quote_note: string | null
  quoted_at: string | null
  buyer_name: string
  buyer_whatsapp: string
  admin_note: string | null
  created_at: string
}

interface ComponentRow {
  id: string
  label: string
  price: number
  quantity: number
}

const statuses: RequestStatus[] = [
  'submitted',
  'reviewing',
  'quoted',
  'accepted',
  'in_progress',
  'delivered',
  'declined',
  'cancelled',
]

export function RequestsPage() {
  const { notify } = useToast()
  const [requests, setRequests] = useState<RequestRow[]>([])
  const [components, setComponents] = useState<Record<string, ComponentRow[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<RequestRow | null>(null)
  const [price, setPrice] = useState(0)
  const [days, setDays] = useState(7)
  const [quoteNote, setQuoteNote] = useState('')
  const [note, setNote] = useState('')
  const [nextStatus, setNextStatus] = useState<RequestStatus>('reviewing')
  const [busy, setBusy] = useState(false)
  const [fileLinks, setFileLinks] = useState<Array<{ path: string; url: string | null }>>([])

  const load = useCallback(async () => {
    try {
      const client = requireClient()
      const [requestResult, componentResult] = await Promise.all([
        client.from('custom_requests').select('*').order('created_at', { ascending: false }).limit(200),
        client.from('request_components').select('id, request_id, label, price, quantity'),
      ])
      if (requestResult.error) throw toAppError(requestResult.error)
      if (componentResult.error) throw toAppError(componentResult.error)

      const grouped: Record<string, ComponentRow[]> = {}
      for (const row of componentResult.data ?? []) {
        const key = row.request_id
        grouped[key] = grouped[key] ?? []
        grouped[key].push({ id: row.id, label: row.label, price: row.price, quantity: row.quantity })
      }

      setComponents(grouped)
      setRequests((requestResult.data ?? []) as RequestRow[])
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return requests.filter((request) => {
      const statusMatch = statusFilter === 'all' || request.status === statusFilter
      const termMatch =
        !term ||
        request.request_code.toLowerCase().includes(term) ||
        request.title.toLowerCase().includes(term) ||
        request.buyer_name.toLowerCase().includes(term) ||
        request.buyer_whatsapp.includes(term)
      return statusMatch && termMatch
    })
  }, [requests, statusFilter, query])

  const openRequest = async (request: RequestRow) => {
    setActive(request)
    setPrice(request.quoted_price ?? 0)
    setDays(request.estimated_days ?? 7)
    setQuoteNote(request.quote_note ?? '')
    setNote(request.admin_note ?? '')
    setNextStatus(request.status === 'quoted' ? 'accepted' : request.status)
    setFileLinks(request.reference_files.map((path) => ({ path, url: null })))

    for (const path of request.reference_files) {
      void signedUrl(REFERENCE_BUCKET, path, 600)
        .then((url) => setFileLinks((prev) => prev.map((item) => (item.path === path ? { ...item, url } : item))))
        .catch(() => undefined)
    }
  }

  const submitQuote = async () => {
    if (!active) return
    if (price < 0) {
      notify('Quote cannot be negative.', 'error')
      return
    }
    setBusy(true)
    try {
      await quoteRequest(active.id, Math.round(price), Math.max(1, Math.round(days)), quoteNote)
      notify(`${active.request_code} quoted at ${formatPrice(price)}.`, 'success')
      setActive(null)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not send the quote.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const changeStatus = async () => {
    if (!active) return
    setBusy(true)
    try {
      await updateRequestStatus(active.id, nextStatus, note)
      notify(`${active.request_code} set to ${nextStatus.replace('_', ' ')}.`, 'success')
      setActive(null)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not update the request.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Custom requests"
        description="Read the brief, price the components, and send a fixed quote with a delivery date."
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={
            'border px-2.5 py-1 text-xs ' +
            (statusFilter === 'all' ? 'border-orange bg-orange/10 text-orange' : 'border-garage-700 text-garage-300')
          }
        >
          All <span className="ml-1 font-mono text-[10px] text-garage-500">{requests.length}</span>
        </button>
        {statuses.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={
              'border px-2.5 py-1 text-xs capitalize ' +
              (statusFilter === status ? 'border-orange bg-orange/10 text-orange' : 'border-garage-700 text-garage-300')
            }
          >
            {status.replace('_', ' ')}
            <span className="ml-1 font-mono text-[10px] text-garage-500">
              {requests.filter((request) => request.status === status).length}
            </span>
          </button>
        ))}
      </div>

      <div className="mb-3 relative max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-garage-500" />
        <TextInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Code, title, buyer"
          className="pl-8"
        />
      </div>

      {loading ? (
        <Spinner label="Loading requests" />
      ) : (
        <DataTable>
          <thead>
            <tr>
              <Th>Request</Th>
              <Th>Type</Th>
              <Th>Buyer</Th>
              <Th>Components</Th>
              <Th>Quote</Th>
              <Th>Status</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((request) => {
              const lines = components[request.id] ?? []
              const estimate = lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
              return (
                <tr key={request.id} className="hover:bg-garage-900/60">
                  <Td>
                    <p className="font-mono text-[11px] text-offwhite">{request.request_code}</p>
                    <p className="max-w-[200px] truncate text-xs text-garage-300">{request.title}</p>
                    <p className="text-[10px] text-garage-500">{relativeTime(request.created_at)}</p>
                  </Td>
                  <Td className="text-xs">
                    {request.kind === 'modify' ? 'Modify' : 'From zero'}
                    {request.base_product_name ? (
                      <span className="block max-w-[140px] truncate text-[10px] text-garage-500">{request.base_product_name}</span>
                    ) : null}
                  </Td>
                  <Td className="text-xs">
                    {request.buyer_name}
                    <span className="block font-mono text-[10px] text-garage-500">{displayPhone(request.buyer_whatsapp)}</span>
                  </Td>
                  <Td className="font-mono text-[11px]">
                    {lines.length} lines
                    <span className="block text-garage-500">{formatPrice(estimate)}</span>
                  </Td>
                  <Td className="whitespace-nowrap font-mono text-[11px]">
                    {request.quoted_price === null ? '—' : formatPrice(request.quoted_price)}
                    {request.estimated_days ? (
                      <span className="block text-[10px] text-garage-500">{request.estimated_days} days</span>
                    ) : null}
                  </Td>
                  <Td>
                    <RequestStatusPill status={request.status} />
                  </Td>
                  <Td>
                    <Button variant="secondary" size="sm" onClick={() => void openRequest(request)}>
                      Open
                    </Button>
                  </Td>
                </tr>
              )
            })}
            {filtered.length === 0 ? (
              <tr>
                <Td className="text-center text-garage-400">No requests match this filter.</Td>
              </tr>
            ) : null}
          </tbody>
        </DataTable>
      )}

      {active ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 px-4 py-8">
          <div className="w-full max-w-3xl border border-garage-600 bg-garage-900">
            <div className="flex items-center justify-between border-b border-garage-700 px-4 py-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-garage-500">
                  {active.kind === 'modify' ? 'Modification' : 'From zero'}
                </p>
                <h2 className="font-display text-xl">{active.request_code}</h2>
              </div>
              <button type="button" onClick={() => setActive(null)} className="text-garage-400 hover:text-offwhite" aria-label="Close">
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-4 p-4">
              <div>
                <p className="text-sm text-offwhite">{active.title}</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-garage-300">{active.description}</p>
                {active.base_product_name ? (
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-garage-500">
                    Base skin: {active.base_product_name}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="border border-garage-800 p-3">
                  <p className="label-eyebrow">Buyer</p>
                  <p className="mt-0.5 text-sm text-offwhite">{active.buyer_name}</p>
                  <a
                    href={`https://wa.me/${active.buyer_whatsapp}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-mono text-[10px] text-amber hover:text-orange"
                  >
                    {displayPhone(active.buyer_whatsapp)}
                  </a>
                </div>
                <div className="border border-garage-800 p-3">
                  <p className="label-eyebrow">Submitted</p>
                  <p className="mt-0.5 text-xs text-garage-200">{formatDateTime(active.created_at)}</p>
                  <p className="text-[10px] text-garage-500">
                    {active.quoted_at ? `Quoted ${formatDateTime(active.quoted_at)}` : 'Not quoted yet'}
                  </p>
                </div>
              </div>

              {(components[active.id] ?? []).length > 0 ? (
                <div className="border border-garage-800">
                  <div className="border-b border-garage-800 px-3 py-2">
                    <p className="label-eyebrow">Selected components</p>
                  </div>
                  <ul className="divide-y divide-garage-800">
                    {(components[active.id] ?? []).map((line) => (
                      <li key={line.id} className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="text-garage-200">
                          {line.label}
                          {line.quantity > 1 ? ` ×${line.quantity}` : ''}
                        </span>
                        <span className="font-mono text-garage-300">{formatPrice(line.price * line.quantity)}</span>
                      </li>
                    ))}
                    <li className="flex items-center justify-between bg-garage-950 px-3 py-2 text-xs">
                      <span className="uppercase tracking-[0.1em] text-garage-400">Component total</span>
                      <span className="font-mono text-amber">
                        {formatPrice(
                          (components[active.id] ?? []).reduce((sum, line) => sum + line.price * line.quantity, 0),
                        )}
                      </span>
                    </li>
                  </ul>
                </div>
              ) : null}

              {fileLinks.length > 0 ? (
                <div className="border border-garage-800 p-3">
                  <p className="label-eyebrow mb-1.5">Reference files</p>
                  <div className="flex flex-wrap gap-3">
                    {fileLinks.map((file) =>
                      file.url ? (
                        <a
                          key={file.path}
                          href={file.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1.5 text-xs text-amber hover:text-orange"
                        >
                          <ExternalLink className="size-3.5" />
                          {file.path.split('/').pop()}
                        </a>
                      ) : (
                        <span key={file.path} className="text-xs text-garage-500">
                          {file.path.split('/').pop()} — link pending
                        </span>
                      ),
                    )}
                  </div>
                </div>
              ) : null}

              <div className="border border-garage-700 bg-garage-950 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <Send className="size-3.5 text-orange" />
                  <p className="text-xs uppercase tracking-[0.12em] text-garage-200">Send a fixed quote</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Field label="Price (IDR)">
                    <NumberInput value={price} min={0} step={5000} onChange={(event) => setPrice(Number(event.target.value))} />
                  </Field>
                  <Field label="Delivery days">
                    <NumberInput value={days} min={1} max={180} onChange={(event) => setDays(Number(event.target.value))} />
                  </Field>
                  <div className="flex items-end">
                    <Button className="w-full" loading={busy} onClick={() => void submitQuote()} icon={<Check className="size-3.5" />}>
                      Send quote
                    </Button>
                  </div>
                </div>
                <div className="mt-2">
                  <Field label="Quote note" hint="Scope, what is included, revision count">
                    <TextArea value={quoteNote} onChange={(event) => setQuoteNote(event.target.value)} className="min-h-16" />
                  </Field>
                </div>
              </div>

              <div className="border-t border-garage-700 pt-3">
                <div className="mb-2 flex items-center gap-2">
                  <MessageSquare className="size-3.5 text-garage-400" />
                  <p className="text-xs uppercase tracking-[0.12em] text-garage-200">Move status</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <Field label="New status">
                    <Select value={nextStatus} onChange={(event) => setNextStatus(event.target.value as RequestStatus)}>
                      {statuses.map((status) => (
                        <option key={status} value={status} className="capitalize">
                          {status.replace('_', ' ')}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Admin note">
                    <TextInput value={note} onChange={(event) => setNote(event.target.value)} />
                  </Field>
                  <div className="flex items-end">
                    <Button variant="secondary" loading={busy} onClick={() => void changeStatus()}>
                      Update
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
