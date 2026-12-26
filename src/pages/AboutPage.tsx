import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Hammer, MessageCircle, ShieldCheck, Users, Wrench } from 'lucide-react'
import { useResolvedSettings } from '../context/SiteContext'
import { Section, SectionHeading, Alert } from '../components/ui/Layout'
import { AnchorButton, LinkButton } from '../components/ui/Button'
import { DutyPill, Tag } from '../components/ui/Pill'
import { fetchDuty } from '../lib/data'
import type { DutyRow } from '../types/domain'
import { displayPhone, waLink } from '../lib/phone'

export default function AboutPage() {
  const settings = useResolvedSettings()
  const [duty, setDuty] = useState<DutyRow[]>([])

  useEffect(() => {
    let active = true
    void fetchDuty()
      .then((rows) => {
        if (active) setDuty(rows)
      })
      .catch(() => {
        if (active) setDuty([])
      })
    return () => {
      active = false
    }
  }, [])

  const paragraphs = settings.aboutLong.split('\n').filter((line) => line.trim().length > 0)

  return (
    <>
      <section className="border-b border-garage-700">
        <div className="mx-auto w-full max-w-[1180px] px-5 py-14 sm:px-8 lg:px-12">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <p className="label-eyebrow mb-2">About</p>
              <h1 className="max-w-2xl text-4xl sm:text-5xl">
                A two-person workshop, not a reseller page.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-garage-300">
                {settings.aboutShort ||
                  'Sewalow Garage sells SA-MP character skins, modding tools, and custom commissions. Everything is built or rebuilt in-house.'}
              </p>
            </div>
            <div className="grid grid-cols-3 divide-x divide-garage-700 border-y border-garage-700">
              <div className="py-4 pr-3">
                <p className="label-eyebrow">Since</p>
                <p className="mt-1 font-display text-2xl">2019</p>
              </div>
              <div className="px-3 py-4">
                <p className="label-eyebrow">Admins</p>
                <p className="mt-1 font-display text-2xl">2</p>
              </div>
              <div className="py-4 pl-3">
                <p className="label-eyebrow">Reply</p>
                <p className="mt-1 font-display text-2xl text-amber">&lt;3h</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <SectionHeading eyebrow="The garage" title="How it started" />
            <div className="prose-garage max-w-2xl">
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
              ) : (
                <Alert tone="info">Business details have not been filled in yet. An admin can update them in settings.</Alert>
              )}
            </div>

            <div className="mt-10">
              <SectionHeading eyebrow="What we do" title="Three kinds of work" />
              <div className="space-y-3">
                {[
                  {
                    icon: Wrench,
                    title: 'Skins, built and checked',
                    body: 'Character models rigged to the SA-MP skeleton, loaded on a live server, and checked for clipping before they reach the store.',
                  },
                  {
                    icon: Hammer,
                    title: 'Custom commissions',
                    body: 'Modifications and full builds with component pricing. Fixed quotes, stated delivery dates, and revisions that do not start a new invoice.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Tools and audits',
                    body: 'Texture packers, model optimisers, and asset reviews for server owners who need their download size under control.',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex gap-4 border border-garage-700 bg-garage-900 p-4">
                    <span className="grid size-9 shrink-0 place-items-center border border-garage-600 bg-garage-950 text-orange">
                      <item.icon className="size-4" strokeWidth={1.75} />
                    </span>
                    <div>
                      <p className="text-sm text-offwhite">{item.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-garage-300">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10">
              <SectionHeading eyebrow="Rules" title="How we work" />
              <ul className="space-y-2.5">
                {[
                  'Prices are fixed in the listing or the quote. No surprise fees after payment.',
                  'Payment is reviewed by a person. Receipts are checked against the amount and reference.',
                  'Slots are held only while the payment countdown runs, then released back to the store.',
                  'Every file ships with setup notes. If something breaks, report it within 48 hours.',
                  'Files are licensed to one server. Resale and reupload end the license.',
                ].map((line) => (
                  <li key={line} className="flex gap-2.5 text-sm leading-relaxed text-garage-200">
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-orange" strokeWidth={1.75} />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="border border-garage-700 bg-garage-900">
              <div className="hazard-rule" />
              <div className="p-5">
                <p className="label-eyebrow">The admins</p>
                <div className="mt-3 space-y-3">
                  {[
                    { name: settings.ownerName, role: 'Owner', phone: settings.ownerWhatsapp, row: duty.find((d) => d.role === 'owner') },
                    { name: settings.adminName, role: 'Admin', phone: settings.adminWhatsapp, row: duty.find((d) => d.role === 'admin') },
                  ].map((person) => (
                    <div key={person.role} className="border border-garage-800 bg-garage-950 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-offwhite">{person.name}</p>
                        <DutyPill status={person.row?.status ?? 'offline'} />
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-garage-500">
                        {person.role}
                      </p>
                      <a
                        href={waLink(person.phone)}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs text-amber hover:text-orange"
                      >
                        <MessageCircle className="size-3.5" />
                        {displayPhone(person.phone)}
                      </a>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-garage-400">
                  Orders route to the owner first while they are on duty. The admin picks up when the owner is away.
                </p>
              </div>
            </div>

            <div className="border border-garage-700 bg-garage-900 p-5">
              <Users className="size-4 text-orange" />
              <p className="mt-2 font-display text-xl">Community</p>
              <p className="mt-1.5 text-sm leading-relaxed text-garage-300">
                Previews, restocks, and work-in-progress shots go up in Discord first. The WhatsApp channel carries
                announcements only.
              </p>
              <div className="mt-4 space-y-2">
                {settings.discordUrl ? <AnchorButton href={settings.discordUrl} variant="secondary" size="sm" className="w-full">Discord server</AnchorButton> : null}
                {settings.whatsappChannelUrl ? (
                  <AnchorButton href={settings.whatsappChannelUrl} variant="secondary" size="sm" className="w-full">
                    WhatsApp channel
                  </AnchorButton>
                ) : null}
              </div>
            </div>

            <div className="border border-garage-700 bg-garage-900 p-5">
              <Tag tone="orange">Availability</Tag>
              <p className="mt-2 text-sm leading-relaxed text-garage-300">
                The custom queue is small on purpose. Four from-zero commissions run at a time so each one gets a
                proper pass instead of a rushed one.
              </p>
              <div className="mt-4">
                <LinkButton to="/custom-request" size="sm" className="w-full">
                  Start a request
                </LinkButton>
              </div>
            </div>
          </aside>
        </div>
      </Section>

      <Section className="border-t border-garage-700">
        <div className="flex flex-col items-start justify-between gap-6 border border-garage-700 bg-garage-900 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl">See what is on the shelf</h2>
            <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-garage-300">
              Every listing shows open slots, sold counts, and compatibility notes before you commit.
            </p>
          </div>
          <Link to="/store" className="inline-flex shrink-0 items-center gap-1.5 text-sm text-amber hover:text-orange">
            Browse the store
          </Link>
        </div>
      </Section>
    </>
  )
}
