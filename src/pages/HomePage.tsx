import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Clock,
  Hammer,
  MessageCircle,
  MessagesSquare,
  Palette,
  Radio,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react'
import { useResolvedSettings, useSite } from '../context/SiteContext'
import { fetchAnnouncements, fetchCatalog, fetchFaqs, fetchStoreCategories } from '../lib/data'
import type { Announcement, Faq, ProductWithInventory, StoreCategory } from '../types/domain'
import { ProductCard, ProductCardSkeleton } from '../components/shop/ProductCard'
import { LinkButton, AnchorButton } from '../components/ui/Button'
import { Section, SectionHeading, Alert } from '../components/ui/Layout'
import { DutyPill } from '../components/ui/Pill'
import { waLink } from '../lib/phone'
import { relativeTime, formatPrice } from '../lib/format'
import { isSupabaseConfigured } from '../lib/env'

const customPricingScope = [
  { id: 'fullped', label: 'Custom Skin Fullped (Base)', price: 20000 },
  { id: 'fullped_mod', label: 'Custom Fullped — per Modif / Object / Part', price: 5000 },
  { id: 'modify_part', label: 'Modify Skin — per Modif / Part / Object', price: 5000 },
]

export default function HomePage() {
  const settings = useResolvedSettings()
  const { duty } = useSite()
  const [products, setProducts] = useState<ProductWithInventory[]>([])
  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [faqs, setFaqs] = useState<Faq[]>([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const [catalog, categoryRows, faqRows, announcementRows] = await Promise.all([
          fetchCatalog(),
          fetchStoreCategories(),
          fetchFaqs(),
          fetchAnnouncements(2),
        ])
        if (!active) return
        setProducts(catalog)
        setCategories(categoryRows.filter((c) => c.isActive))
        setFaqs(faqRows)
        setAnnouncements(announcementRows)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load the store.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const featured = useMemo(
    () => products.filter((product) => product.isFeatured && product.status !== 'sold_out').slice(0, 3),
    [products],
  )

  const bestSellers = useMemo(
    () =>
      [...products]
        .filter((product) => product.isBestSeller)
        .sort((a, b) => b.salesCount - a.salesCount)
        .slice(0, 3),
    [products],
  )

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const product of products) {
      map.set(product.category, (map.get(product.category) ?? 0) + 1)
    }
    return map
  }, [products])

  const ownerDuty = duty.find((row) => row.role === 'owner')
  const adminDuty = duty.find((row) => row.role === 'admin')
  const anyoneLive = duty.some((row) => row.status === 'online')

  const discordLink = settings.discordUrl || 'https://discord.gg/sewalowgarage'
  const waChannelLink = settings.whatsappChannelUrl || 'https://whatsapp.com/channel/sewalowgarage'

  return (
    <>
      <div className="overflow-hidden border-b border-garage-700 bg-garage-900">
        <div className="marquee-track flex w-max items-center gap-10 py-2.5 text-xs">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center gap-8 px-4">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-amber">
                <Radio className="size-3.5 text-orange" />
                Sewalow Garage Info
              </span>
              <span className="text-garage-200">
                Custom Skin Fullped Rp 20.000 · Modif / Object / Part Rp 5.000 · Modify Skin Rp 5.000 / part
              </span>
              <a
                href={discordLink}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-orange underline-offset-4 hover:underline"
              >
                <MessagesSquare className="size-3.5" />
                Join Discord
              </a>
              <a
                href={waChannelLink}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-signal-green underline-offset-4 hover:underline"
              >
                <MessageCircle className="size-3.5" />
                Saluran WhatsApp
              </a>
            </div>
          ))}
        </div>
      </div>

      <section className="relative overflow-hidden border-b border-garage-700">
        <div className="absolute inset-0 grid-plate opacity-[0.35]" aria-hidden="true" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(242,140,40,0.14),transparent_55%)]" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-[1180px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="animate-fade-up">
              <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.16em] text-garage-300">
                <span className="text-orange">Est. 2019</span>
                <span className="text-garage-600">·</span>
                <span>{settings.ownerName} &amp; {settings.adminName}</span>
                {anyoneLive ? (
                  <>
                    <span className="text-garage-600">·</span>
                    <span className="inline-flex items-center gap-1.5 text-signal-green">
                      <span className="size-1.5 animate-pulse rounded-full bg-signal-green" />
                      Staff online
                    </span>
                  </>
                ) : null}
              </p>

              <h1 className="max-w-2xl text-[2.6rem] leading-[0.98] sm:text-6xl lg:text-[4.1rem]">
                {settings.heroHeadline}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-garage-200 sm:text-lg">
                {settings.heroSubheadline}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <LinkButton to="/store" size="lg" icon={<Boxes className="size-4" />}>
                  Shop now
                </LinkButton>
                <LinkButton to="/custom-request" size="lg" variant="secondary" icon={<Palette className="size-4" />}>
                  Custom request
                </LinkButton>
                <AnchorButton
                  href={waLink(settings.ownerWhatsapp, 'Hi Sewalow Garage, I have a question about a product.')}
                  size="lg"
                  variant="ghost"
                  icon={<MessageCircle className="size-4" />}
                >
                  Ask the owner
                </AnchorButton>
              </div>

              <dl className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-garage-700 border-y border-garage-700">
                <div className="py-4 pr-4">
                  <dt className="label-eyebrow">Products live</dt>
                  <dd className="mt-1 font-display text-2xl text-offwhite">{products.length}</dd>
                </div>
                <div className="px-4 py-4">
                  <dt className="label-eyebrow">Slots open</dt>
                  <dd className="mt-1 font-display text-2xl text-amber">
                    {products.reduce((sum, product) => sum + product.availableSlots, 0)}
                  </dd>
                </div>
                <div className="py-4 pl-4">
                  <dt className="label-eyebrow">Avg. reply</dt>
                  <dd className="mt-1 font-display text-2xl text-offwhite">Under 3h</dd>
                </div>
              </dl>
            </div>

            <div className="relative">
              <div className="border border-garage-700 bg-garage-900">
                <div className="hazard-rule" />
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="label-eyebrow">Duty board</p>
                    <Clock className="size-3.5 text-garage-500" />
                  </div>
                  <div className="mt-4 space-y-3">
                    {[
                      { name: settings.ownerName, role: 'Owner', row: ownerDuty },
                      { name: settings.adminName, role: 'Admin', row: adminDuty },
                    ].map((entry) => (
                      <div
                        key={entry.role}
                        className="flex items-center justify-between gap-3 border border-garage-800 bg-garage-950 px-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm text-offwhite">{entry.name}</p>
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-garage-500">
                            {entry.role}
                          </p>
                        </div>
                        <DutyPill status={entry.row?.status ?? 'offline'} />
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-garage-400">
                    New orders route to the owner first. If the owner is off duty, they go to the admin.
                  </p>
                  <div className="mt-4 border-t border-garage-800 pt-4">
                    <p className="label-eyebrow mb-2">Latest note</p>
                    <p className="text-xs leading-relaxed text-garage-300">
                      {ownerDuty?.note || adminDuty?.note || 'No duty note posted. Orders are still reviewed daily.'}
                    </p>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-garage-600">
                      Updated {relativeTime(ownerDuty?.updatedAt ?? adminDuty?.updatedAt)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="border border-garage-700 bg-garage-900 p-4">
                  <ShieldCheck className="size-4 text-orange" />
                  <p className="mt-2 text-sm text-offwhite">Checked on a live server</p>
                  <p className="mt-1 text-xs text-garage-400">Every skin is loaded before it is listed.</p>
                </div>
                <div className="border border-garage-700 bg-garage-900 p-4">
                  <Zap className="size-4 text-amber" />
                  <p className="mt-2 text-sm text-offwhite">Manual payment review</p>
                  <p className="mt-1 text-xs text-garage-400">A human confirms every transfer.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error ? (
        <Section>
          <Alert tone="danger" title="Store unavailable">
            {error}
            {!isSupabaseConfigured ? ' Supabase environment variables are missing.' : null}
          </Alert>
        </Section>
      ) : null}

      {announcements.length > 0 && !error ? (
        <div className="border-b border-garage-700 bg-garage-900">
          <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-8 lg:px-12">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber">Bulletin</span>
            <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
              {announcements.map((item) => (
                <p key={item.id} className="text-sm text-garage-200">
                  <span className="text-offwhite">{item.title}.</span> {item.body}
                </p>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <Section>
        <SectionHeading
          eyebrow="Featured"
          title="Picked from the bench"
          description="Three listings with open slots and files that have already survived a busy server."
          action={
            <Link to="/store" className="inline-flex items-center gap-1.5 text-sm text-amber hover:text-orange">
              All products <ArrowRight className="size-3.5" />
            </Link>
          }
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? [0, 1, 2].map((key) => <ProductCardSkeleton key={key} />)
            : featured.map((product) => <ProductCard key={product.id} product={product} />)}
          {!loading && featured.length === 0 ? (
            <p className="col-span-full border border-dashed border-garage-700 px-4 py-10 text-center text-sm text-garage-300">
              No featured products right now. The full catalog is still open.
            </p>
          ) : null}
        </div>
      </Section>

      <Section className="border-y border-garage-700 bg-garage-900/40">
        <SectionHeading
          eyebrow="Best sellers"
          title="What people keep buying"
          description="Ranked by delivered orders, not by how recently a listing was added."
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? [0, 1, 2].map((key) => <ProductCardSkeleton key={key} />)
            : bestSellers.map((product) => <ProductCard key={product.id} product={product} compact />)}
          {!loading && bestSellers.length === 0 ? (
            <p className="col-span-full border border-dashed border-garage-700 px-4 py-10 text-center text-sm text-garage-300">
              No best sellers marked yet.
            </p>
          ) : null}
        </div>
      </Section>

      <Section>
        <SectionHeading
          eyebrow="Categories"
          title="Store shelves"
          description="Skins, tools, and custom categories managed by the workshop."
        />
        <div className="grid gap-4 md:grid-cols-3">
          {categories.map((cat) => {
            const icons: Record<string, typeof Bike> = {
              samp_skins: Bike,
              tools: Wrench,
              other: Palette,
            }
            const Icon = icons[cat.slug] ?? Palette
            return (
              <Link
                key={cat.slug}
                to={`/store?category=${cat.slug}`}
                className="group hover-lift flex flex-col justify-between border border-garage-700 bg-garage-900 p-5 transition-all duration-200 hover:border-orange/60"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="grid size-10 place-items-center border border-garage-600 bg-garage-950 text-orange transition-colors group-hover:border-orange/50">
                      <Icon className="size-4.5" strokeWidth={1.75} />
                    </span>
                    <span className="font-mono text-[11px] text-garage-500">{counts.get(cat.slug) ?? 0} items</span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl text-offwhite">{cat.label}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-garage-300">{cat.description}</p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-garage-400 group-hover:text-amber">
                  Open shelf <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            )
          })}
        </div>
      </Section>

      <Section className="border-y border-garage-700 bg-garage-900/40">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center">
          <div>
            <p className="label-eyebrow mb-3">Custom commissions</p>
            <h2 className="text-3xl sm:text-4xl">Clear pricing. Built to order.</h2>
            <p className="mt-4 text-sm leading-relaxed text-garage-300">
              Two ways to order custom work. Send an image of your own skin to modify it, or commission a Custom Skin
              Fullped from zero. You see the estimate live as you add modif, objects, or parts.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                { icon: Palette, text: 'Custom Skin Fullped: Rp 20.000 base + Rp 5.000 per modif / object / part.' },
                { icon: Hammer, text: 'Modify your own skin: upload your skin image, Rp 5.000 per modif / part / object.' },
                { icon: CheckCircle2, text: 'Fixed quote and delivery date confirmed via WhatsApp before work starts.' },
              ].map((item) => (
                <li key={item.text} className="flex gap-3">
                  <item.icon className="mt-0.5 size-4 shrink-0 text-orange" strokeWidth={1.75} />
                  <span className="text-sm leading-relaxed text-garage-200">{item.text}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton to="/custom-request" icon={<Palette className="size-4" />}>
                Start a request
              </LinkButton>
              <LinkButton to="/faq" variant="secondary">
                Read the process
              </LinkButton>
            </div>
          </div>

          <div className="border border-garage-700 bg-garage-950">
            <div className="flex items-center justify-between border-b border-garage-700 px-4 py-3">
              <p className="label-eyebrow">Custom skin pricing</p>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-garage-500">Standard rate</span>
            </div>
            <div className="divide-y divide-garage-800">
              {customPricingScope.map((row) => (
                <div key={row.id} className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm text-garage-200">{row.label}</span>
                  <span className="font-mono text-xs text-amber">{formatPrice(row.price)}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-garage-700 bg-garage-900 px-4 py-3">
              <span className="text-xs uppercase tracking-[0.14em] text-garage-400">Example Fullped + 1 Part</span>
              <span className="font-display text-xl text-orange">{formatPrice(25000)}</span>
            </div>
            <p className="px-4 py-3 text-[11px] leading-relaxed text-garage-500">
              Upload your own skin image for modifications, or attach references for a Fullped build.
            </p>
          </div>
        </div>
      </Section>

      <Section className="border-y border-garage-700 bg-garage-900/40">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="label-eyebrow mb-3">Questions</p>
            <h2 className="text-3xl sm:text-4xl">Before you order</h2>
            <p className="mt-4 text-sm leading-relaxed text-garage-300">
              The five questions that come up most often. The FAQ page has the rest, including payment, delivery, and
              the license rules.
            </p>
            <div className="mt-6">
              <LinkButton to="/faq" variant="secondary" icon={<ArrowRight className="size-4" />}>
                Full FAQ
              </LinkButton>
            </div>
          </div>
          <div className="border-t border-garage-700">
            {(loading ? [] : faqs.slice(0, 5)).map((faq) => (
              <details key={faq.id} className="group border-b border-garage-700 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm text-offwhite">
                  {faq.question}
                  <ChevronDown className="size-4 shrink-0 text-garage-500 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-garage-300">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>

      <Section>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between border border-garage-700 bg-garage-900 p-6">
            <div>
              <MessagesSquare className="size-5 text-orange" />
              <h3 className="mt-4 font-display text-2xl">Discord</h3>
              <p className="mt-2 text-sm leading-relaxed text-garage-300">
                Preview drops, screenshots from other servers, and a place to ask before you buy. Most previews go up
                here before they reach the store.
              </p>
            </div>
            <div className="mt-6">
              <AnchorButton href={settings.discordUrl || 'https://discord.com'} variant="secondary" icon={<MessagesSquare className="size-4" />}>
                Join the server
              </AnchorButton>
            </div>
          </div>
          <div className="flex flex-col justify-between border border-garage-700 bg-garage-900 p-6">
            <div>
              <MessageCircle className="size-5 text-amber" />
              <h3 className="mt-4 font-display text-2xl">WhatsApp channel</h3>
              <p className="mt-2 text-sm leading-relaxed text-garage-300">
                Restocks, queue openings, and slot returns. One-way announcements, no group chat noise.
              </p>
            </div>
            <div className="mt-6">
              <AnchorButton
                href={settings.whatsappChannelUrl || waLink(settings.adminWhatsapp)}
                variant="secondary"
                icon={<BadgeCheck className="size-4" />}
              >
                Follow the channel
              </AnchorButton>
            </div>
          </div>
        </div>
      </Section>

      <Section className="border-t border-garage-700">
        <div className="flex flex-col items-start justify-between gap-6 border border-garage-700 bg-gradient-to-r from-garage-900 to-garage-950 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-3xl">Open slots do not wait.</h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-garage-300">
              Slots are released back to the store when an order expires. If something you wanted is sold out, the
              fastest way to hear about a return is the WhatsApp channel.
            </p>
          </div>
          <div className="flex shrink-0 gap-3">
            <LinkButton to="/store" size="lg">
              Browse the store
            </LinkButton>
          </div>
        </div>
      </Section>
    </>
  )
}
