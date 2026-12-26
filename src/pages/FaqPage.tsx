import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, MessageCircle, Search, X } from 'lucide-react'
import { fetchFaqs } from '../lib/data'
import type { Faq } from '../types/domain'
import { Section, Spinner, EmptyState, Alert } from '../components/ui/Layout'
import { TextInput } from '../components/ui/Field'
import { AnchorButton } from '../components/ui/Button'
import { useResolvedSettings } from '../context/SiteContext'
import { waLink } from '../lib/phone'

const groups = [
  { id: 'ordering', label: 'Ordering', match: /purchase|order|payment|expire/i },
  { id: 'custom', label: 'Custom work', match: /custom|skin ordering|development|change/i },
  { id: 'files', label: 'Files and license', match: /resell|0\.3\.dl|broken|file|license/i },
  { id: 'support', label: 'Support', match: /admin|available|support/i },
]

export default function FaqPage() {
  const settings = useResolvedSettings()
  const [faqs, setFaqs] = useState<Faq[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<string>('all')

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const rows = await fetchFaqs()
        if (active) setFaqs(rows)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load the FAQ.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return faqs.filter((faq) => {
      const groupMatch = group === 'all' || groups.find((entry) => entry.id === group)?.match.test(faq.question)
      const termMatch =
        !term || faq.question.toLowerCase().includes(term) || faq.answer.toLowerCase().includes(term)
      return groupMatch && termMatch
    })
  }, [faqs, query, group])

  return (
    <>
      <section className="border-b border-garage-700">
        <div className="mx-auto w-full max-w-[1180px] px-5 py-12 sm:px-8 lg:px-12">
          <p className="label-eyebrow mb-2">FAQ</p>
          <h1 className="max-w-2xl text-4xl sm:text-5xl">Answers before the invoice.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-garage-300">
            Payment, delivery, licensing, and how custom quotes work. If a question is missing, the WhatsApp number in
            the footer reaches a person, not a bot.
          </p>
        </div>
      </section>

      <Section>
        <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-garage-500" />
              <TextInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search questions"
                className="pl-8"
                aria-label="Search FAQ"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-garage-500 hover:text-offwhite"
                  aria-label="Clear search"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>

            <div className="space-y-0.5">
              {[{ id: 'all', label: 'All questions' }, ...groups].map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setGroup(entry.id)}
                  className={
                    'block w-full px-2 py-2 text-left text-sm transition-colors ' +
                    (group === entry.id
                      ? 'bg-garage-800 text-offwhite'
                      : 'text-garage-300 hover:bg-garage-900 hover:text-offwhite')
                  }
                >
                  {entry.label}
                </button>
              ))}
            </div>

            <div className="border border-garage-700 bg-garage-900 p-4">
              <p className="text-sm text-offwhite">Still stuck?</p>
              <p className="mt-1 text-xs leading-relaxed text-garage-400">
                Message an admin on WhatsApp. Include your order code if you have one.
              </p>
              <AnchorButton
                href={waLink(settings.ownerWhatsapp, 'Hi, I have a question from the FAQ page.')}
                size="sm"
                className="mt-3 w-full"
                icon={<MessageCircle className="size-3.5" />}
              >
                Ask the owner
              </AnchorButton>
            </div>
          </aside>

          <div>
            {error ? (
              <div className="mb-4">
                <Alert tone="danger" title="FAQ unavailable">
                  {error}
                </Alert>
              </div>
            ) : null}

            {loading ? <Spinner label="Loading questions" /> : null}

            {!loading && !error ? (
              <div className="border-t border-garage-700">
                {filtered.map((faq) => (
                  <details key={faq.id} className="group border-b border-garage-700 py-4">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                      <span className="text-sm text-offwhite sm:text-base">{faq.question}</span>
                      <ChevronDown className="mt-0.5 size-4 shrink-0 text-garage-500 transition-transform group-open:rotate-180" />
                    </summary>
                    <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-garage-300">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            ) : null}

            {!loading && !error && filtered.length === 0 ? (
              <EmptyState
                title="No question matches that"
                description="Try a broader term, or ask an admin directly."
              />
            ) : null}

            <p className="mt-6 text-xs leading-relaxed text-garage-500">
              Files are sold under the license described in the{' '}
              <Link to="/terms" className="text-amber hover:text-orange">
                terms of service
              </Link>
              .
            </p>
          </div>
        </div>
      </Section>
    </>
  )
}
