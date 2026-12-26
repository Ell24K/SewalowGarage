import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CalendarClock,
  Check,
  FileUp,
  Hammer,
  MessageCircle,
  Minus,
  Palette,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { fetchCatalog, fetchComponentCatalog } from '../lib/data'
import { submitCustomRequest } from '../lib/checkout'
import { uploadReferenceFiles } from '../lib/storage'
import { createRequestSchema } from '../lib/validation'
import type { ComponentCatalogItem, ProductWithInventory, RequestResult, RequestKind } from '../types/domain'
import { formatPrice } from '../lib/format'
import { Section, Alert, Spinner } from '../components/ui/Layout'
import { Button, AnchorButton, LinkButton } from '../components/ui/Button'
import { Field, TextArea, TextInput, Select } from '../components/ui/Field'
import { Tag } from '../components/ui/Pill'
import { useResolvedSettings } from '../context/SiteContext'
import { useToast } from '../context/ToastContext'
import { cn } from '../lib/format'
import { isValidPhone } from '../lib/phone'

const steps = [
  { label: 'Scope', hint: 'What needs building' },
  { label: 'Components', hint: 'How it gets priced' },
  { label: 'Details', hint: 'Who to contact' },
]

export default function CustomRequestPage() {
  const [searchParams] = useSearchParams()
  const settings = useResolvedSettings()
  const { notify } = useToast()

  const presetProduct = searchParams.get('product') ?? ''
  const presetKind = searchParams.get('kind') === 'from_zero' ? 'from_zero' : searchParams.get('kind') === 'modify' ? 'modify' : null

  const [kind, setKind] = useState<RequestKind>(presetKind ?? 'modify')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [baseProductId, setBaseProductId] = useState(presetProduct)
  const [selection, setSelection] = useState<Record<string, number>>({})
  const [files, setFiles] = useState<File[]>([])
  const [catalog, setCatalog] = useState<ProductWithInventory[]>([])
  const [components, setComponents] = useState<ComponentCatalogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [result, setResult] = useState<RequestResult | null>(null)

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const [products, catalogRows] = await Promise.all([fetchCatalog(), fetchComponentCatalog()])
        if (!active) return
        setCatalog(products)
        setComponents(catalogRows)
        if (presetProduct && products.some((product) => product.slug === presetProduct)) {
          const match = products.find((product) => product.slug === presetProduct)
          if (match) setBaseProductId(match.id)
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load request options.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [presetProduct])

  useEffect(() => {
    setSelection({})
  }, [kind])

  const skinProducts = useMemo(
    () => catalog.filter((product) => product.category === 'samp_skins' && product.status !== 'sold_out'),
    [catalog],
  )

  const relevantComponents = useMemo(
    () => components.filter((component) => component.kind === kind),
    [components, kind],
  )

  const baseProduct = useMemo(
    () => skinProducts.find((product) => product.id === baseProductId) ?? null,
    [skinProducts, baseProductId],
  )

  const estimate = useMemo(() => {
    let total = kind === 'modify' && baseProduct ? baseProduct.price : 0
    for (const component of relevantComponents) {
      const quantity = selection[component.code] ?? 0
      total += component.price * quantity
    }
    return total
  }, [kind, baseProduct, relevantComponents, selection])

  const selectedCodes = useMemo(
    () =>
      relevantComponents
        .filter((component) => (selection[component.code] ?? 0) > 0)
        .map((component) => ({ code: component.code, quantity: selection[component.code] })),
    [relevantComponents, selection],
  )

  const toggleComponent = (code: string) => {
    setSelection((prev) => {
      const next = { ...prev }
      if (next[code]) delete next[code]
      else next[code] = 1
      return next
    })
  }

  const bumpComponent = (code: string, delta: number, max = 4) => {
    setSelection((prev) => {
      const current = prev[code] ?? 0
      const next = Math.min(max, Math.max(0, current + delta))
      const copy = { ...prev }
      if (next === 0) delete copy[code]
      else copy[code] = next
      return copy
    })
  }

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return
    const merged = [...files, ...Array.from(incoming)].slice(0, 6)
    setFiles(merged)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const parsed = createRequestSchema.safeParse({
      buyerName,
      buyerWhatsapp: buyerPhone,
      title,
      description,
      kind,
      baseProductId: kind === 'modify' ? baseProductId : null,
      components: selectedCodes,
    })
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Check the form.')
      return
    }

    setSubmitting(true)
    try {
      const batchId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      const uploaded = files.length > 0 ? await uploadReferenceFiles(files, batchId) : []
      const response = await submitCustomRequest({
        kind,
        title: parsed.data.title,
        description: parsed.data.description,
        buyerName: parsed.data.buyerName,
        buyerWhatsapp: parsed.data.buyerWhatsapp,
        baseProductId: parsed.data.baseProductId,
        components: parsed.data.components,
        files: uploaded,
      })
      setResult(response)
      notify('Request submitted. An admin will send a fixed quote.', 'success')
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not submit the request.'
      setFormError(message)
      notify(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Section>
        <Spinner label="Loading the workshop" />
      </Section>
    )
  }

  if (result) {
    return (
      <Section>
        <div className="mx-auto max-w-2xl">
          <div className="border border-garage-700 bg-garage-900">
            <div className="hazard-rule" />
            <div className="p-6">
              <Tag tone="amber">Request received</Tag>
              <h1 className="mt-3 font-display text-3xl">{result.requestCode}</h1>
              <p className="mt-2 text-sm leading-relaxed text-garage-300">
                Your request is with {result.routeTarget === 'owner' ? settings.ownerName : settings.adminName}. An
                admin will read the details and reply on WhatsApp with a fixed quote and a delivery date.
              </p>
              <dl className="mt-6 divide-y divide-garage-800 border-y border-garage-700">
                <div className="flex justify-between py-3">
                  <dt className="text-sm text-garage-400">Estimate shown</dt>
                  <dd className="font-display text-xl text-amber">{formatPrice(result.estimatedPrice)}</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-sm text-garage-400">Routed to</dt>
                  <dd className="text-sm text-garage-200">
                    {result.routeTarget === 'owner' ? settings.ownerName : settings.adminName}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-relaxed text-garage-500">
                Estimates cover the components you selected. Final quotes can differ when the reference needs work
                that is not on the list.
              </p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <AnchorButton href={result.whatsappUrl} icon={<MessageCircle className="size-4" />}>
                  Send the request on WhatsApp
                </AnchorButton>
                <LinkButton to={`/request/${result.requestCode}?token=${result.trackingToken}`} variant="secondary">
                  View request status
                </LinkButton>
              </div>
            </div>
          </div>
        </div>
      </Section>
    )
  }

  return (
    <>
      <section className="border-b border-garage-700">
        <div className="mx-auto w-full max-w-[1180px] px-5 py-12 sm:px-8 lg:px-12">
          <p className="label-eyebrow mb-2">Custom request</p>
          <h1 className="max-w-2xl text-4xl sm:text-5xl">Describe the skin. Pick the parts. See the price.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-garage-300">
            The estimate updates as you tick components. An admin replaces it with a fixed quote after reading your
            reference, and work starts once you accept.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {steps.map((step, index) => (
              <span
                key={step.label}
                className="inline-flex items-center gap-2 border border-garage-700 bg-garage-900 px-3 py-1.5"
              >
                <span className="grid size-5 place-items-center bg-garage-800 font-mono text-[10px] text-orange">
                  {index + 1}
                </span>
                <span className="text-xs text-garage-200">{step.label}</span>
                <span className="text-[10px] text-garage-500">{step.hint}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <Section>
        {error ? (
          <Alert tone="danger" title="Workshop options unavailable">
            {error}
          </Alert>
        ) : null}

        {!settings.shopOpen ? (
          <div className="mb-5">
            <Alert tone="warning" title="Requests paused">
              The garage is not accepting new requests right now. Follow the WhatsApp channel for the reopen date.
            </Alert>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-garage-200">1. Request type</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    {
                      value: 'modify' as RequestKind,
                      icon: Hammer,
                      title: 'Modify an existing skin',
                      body: 'Start from a skin in the store and change the parts you want.',
                    },
                    {
                      value: 'from_zero' as RequestKind,
                      icon: Palette,
                      title: 'Build from zero',
                      body: 'A new character from your reference, modelled and textured from scratch.',
                    },
                  ]
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setKind(option.value)}
                    className={cn(
                      'flex flex-col border p-4 text-left transition-colors',
                      kind === option.value
                        ? 'border-orange bg-orange/8'
                        : 'border-garage-700 bg-garage-900 hover:border-garage-500',
                    )}
                  >
                    <option.icon className={cn('size-4', kind === option.value ? 'text-orange' : 'text-garage-400')} />
                    <span className="mt-2 text-sm text-offwhite">{option.title}</span>
                    <span className="mt-1 text-xs leading-relaxed text-garage-400">{option.body}</span>
                  </button>
                ))}
              </div>
            </div>

            {kind === 'modify' ? (
              <Field label="Base skin" required hint="The listing you want changed">
                <Select value={baseProductId} onChange={(event) => setBaseProductId(event.target.value)}>
                  <option value="">Choose a skin from the store</option>
                  {skinProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — {formatPrice(product.price)}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}

            <Field label="Request title" required hint={`${title.length}/120`}>
              <TextInput
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Mechanic with a red jacket and a tool bag"
                maxLength={120}
              />
            </Field>

            <Field label="What should change" required hint={`${description.length}/4000`}>
              <TextArea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the outfit, colors, props, and anything the reference does not show. Mention the server version if it matters."
                className="min-h-32"
                maxLength={4000}
              />
            </Field>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-garage-200">2. Components</p>
              <div className="space-y-2">
                {relevantComponents.map((component) => {
                  const quantity = selection[component.code] ?? 0
                  const active = quantity > 0
                  return (
                    <div
                      key={component.id}
                      className={cn(
                        'flex items-start gap-3 border p-3 transition-colors',
                        active ? 'border-orange/60 bg-orange/5' : 'border-garage-700 bg-garage-900',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleComponent(component.code)}
                        className={cn(
                          'mt-0.5 grid size-5 shrink-0 place-items-center border',
                          active ? 'border-orange bg-orange text-garage-950' : 'border-garage-500 text-transparent',
                        )}
                        aria-pressed={active}
                        aria-label={`Toggle ${component.label}`}
                      >
                        <Check className="size-3" strokeWidth={3} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm text-offwhite">{component.label}</p>
                          <p className="shrink-0 font-mono text-xs text-amber">{formatPrice(component.price)}</p>
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-garage-400">{component.description}</p>
                      </div>
                      {active ? (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => bumpComponent(component.code, -1)}
                            className="grid size-6 place-items-center border border-garage-600 text-garage-300"
                            aria-label={`Remove one ${component.label}`}
                          >
                            <Minus className="size-3" />
                          </button>
                          <span className="w-6 text-center font-mono text-xs">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => bumpComponent(component.code, 1)}
                            disabled={quantity >= 4}
                            className="grid size-6 place-items-center border border-garage-600 text-garage-300 disabled:opacity-40"
                            aria-label={`Add one ${component.label}`}
                          >
                            <Plus className="size-3" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
                {relevantComponents.length === 0 ? (
                  <p className="border border-dashed border-garage-700 px-4 py-6 text-sm text-garage-300">
                    No components are listed for this request type. Send the request anyway and the admin will quote it
                    by hand.
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-garage-200">
                3. Reference files <span className="text-garage-500">(optional)</span>
              </p>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-garage-600 bg-garage-900 px-4 py-8 text-center transition-colors hover:border-orange/60">
                <FileUp className="size-5 text-garage-400" />
                <span className="text-sm text-garage-200">Add images or an archive</span>
                <span className="text-xs text-garage-500">Up to 6 files · PNG, JPG, WEBP, PDF, ZIP · max 8 MB each</span>
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,application/pdf,.zip"
                  className="hidden"
                  onChange={(event) => addFiles(event.target.files)}
                />
              </label>
              {files.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {files.map((file, index) => (
                    <li
                      key={`${file.name}-${index}`}
                      className="flex items-center justify-between border border-garage-800 bg-garage-900 px-3 py-2 text-xs"
                    >
                      <span className="truncate text-garage-200">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => setFiles((prev) => prev.filter((_, i) => i !== index))}
                        className="text-garage-500 hover:text-signal-red"
                        aria-label={`Remove ${file.name}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-garage-200">4. Your details</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Your name" required>
                  <TextInput value={buyerName} onChange={(event) => setBuyerName(event.target.value)} autoComplete="name" />
                </Field>
                <Field
                  label="WhatsApp"
                  required
                  error={buyerPhone && !isValidPhone(buyerPhone) ? 'Use a full number, e.g. 6281234567890' : null}
                >
                  <TextInput
                    value={buyerPhone}
                    onChange={(event) => setBuyerPhone(event.target.value)}
                    placeholder="6281234567890"
                    inputMode="tel"
                    autoComplete="tel"
                  />
                </Field>
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-20 lg:self-start">
            <div className="border border-garage-700 bg-garage-900">
              <div className="flex items-center justify-between border-b border-garage-700 px-4 py-3">
                <p className="label-eyebrow">Estimate</p>
                <Sparkles className="size-3.5 text-amber" />
              </div>
              <div className="divide-y divide-garage-800">
                {kind === 'modify' ? (
                  <div className="flex items-items-start justify-between px-4 py-2.5">
                    <div>
                      <p className="text-xs text-garage-200">Base skin</p>
                      <p className="font-mono text-[10px] text-garage-500">
                        {baseProduct ? baseProduct.name : 'Not chosen'}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-garage-200">
                      {baseProduct ? formatPrice(baseProduct.price) : '—'}
                    </span>
                  </div>
                ) : null}

                {selectedCodes.length > 0 ? (
                  selectedCodes.map((item) => {
                    const component = relevantComponents.find((row) => row.code === item.code)
                    if (!component) return null
                    return (
                      <div key={item.code} className="flex items-start justify-between px-4 py-2.5">
                        <div>
                          <p className="text-xs text-garage-200">
                            {component.label}
                            {item.quantity > 1 ? ` ×${item.quantity}` : ''}
                          </p>
                        </div>
                        <span className="font-mono text-xs text-garage-200">
                          {formatPrice(component.price * item.quantity)}
                        </span>
                      </div>
                    )
                  })
                ) : (
                  <div className="px-4 py-3 text-xs text-garage-500">No components selected yet.</div>
                )}
              </div>

              <div className="border-t border-garage-700 bg-garage-950 px-4 py-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs uppercase tracking-[0.12em] text-garage-400">Estimated total</span>
                  <span className="font-display text-2xl text-amber">{formatPrice(estimate)}</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-garage-500">
                  Not a final quote. The admin confirms scope, then sends a fixed price and a delivery date.
                </p>
              </div>

              <div className="border-t border-garage-700 p-4">
                {formError ? (
                  <div className="mb-3">
                    <Alert tone="danger">{formError}</Alert>
                  </div>
                ) : null}
                <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={!settings.shopOpen}>
                  Submit request
                </Button>
                <div className="mt-3 flex items-center gap-2 text-[11px] text-garage-500">
                  <CalendarClock className="size-3.5 shrink-0" />
                  Typical reply within one working day.
                </div>
              </div>
            </div>

            <div className="mt-3 border border-garage-700 bg-garage-900/60 p-4">
              <p className="text-xs leading-relaxed text-garage-400">
                Need to talk first? Message the owner on WhatsApp and mention the request type. You can also{' '}
                <a
                  href={`https://wa.me/${settings.ownerWhatsapp}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-amber hover:text-orange"
                >
                  ask about a reference
                </a>{' '}
                before filling the form.
              </p>
            </div>
          </div>
        </form>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            { title: 'Send the reference', body: 'Screenshots, sketches, or a link. The more angles, the fewer revisions.' },
            { title: 'Read the quote', body: 'The admin answers with a fixed price, a date, and what is included.' },
            { title: 'Approve and track', body: 'You accept, work starts, and the request page shows each status change.' },
          ].map((card, index) => (
            <div key={card.title} className="border border-garage-700 bg-garage-900 p-5">
              <span className="font-mono text-[11px] text-orange">0{index + 1}</span>
              <p className="mt-1 font-display text-xl">{card.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-garage-300">{card.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex items-center gap-2 text-sm text-garage-400">
          <ArrowRight className="size-4 text-amber" />
          Already sent a request?{' '}
          <LinkButton to="/track-request" variant="quiet" size="sm">
            Track it here
          </LinkButton>
        </div>
      </Section>
    </>
  )
}
