import { Clock, Mail, MessageCircle, MessagesSquare, ShieldCheck } from 'lucide-react'
import { useResolvedSettings } from '../context/SiteContext'
import { Section } from '../components/ui/Layout'
import { AnchorButton, LinkButton } from '../components/ui/Button'
import { DutyPill } from '../components/ui/Pill'
import { displayPhone, waLink } from '../lib/phone'
import { useSite } from '../context/SiteContext'

export default function ContactPage() {
  const settings = useResolvedSettings()
  const { duty } = useSite()

  const owner = duty.find((row) => row.role === 'owner')
  const admin = duty.find((row) => row.role === 'admin')

  return (
    <>
      <section className="border-b border-garage-700">
        <div className="mx-auto w-full max-w-[1180px] px-5 py-12 sm:px-8 lg:px-12">
          <p className="label-eyebrow mb-2">Contact</p>
          <h1 className="max-w-2xl text-4xl sm:text-5xl">Reach the person doing the work.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-garage-300">
            Two numbers, two people. Orders go to whoever is on duty. Questions about a listing can go to either.
          </p>
        </div>
      </section>

      <Section>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="border border-garage-700 bg-garage-900">
            <div className="hazard-rule" />
            <div className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="label-eyebrow">Owner</p>
                  <h2 className="mt-1 font-display text-2xl">{settings.ownerName}</h2>
                </div>
                <DutyPill status={owner?.status ?? 'offline'} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-garage-300">
                First in line for new orders, custom commissions, and pricing questions.
              </p>
              <p className="mt-4 font-mono text-sm text-offwhite">{displayPhone(settings.ownerWhatsapp)}</p>
              <div className="mt-4">
                <AnchorButton
                  href={waLink(settings.ownerWhatsapp, 'Hi Sewalow Garage, I have a question.')}
                  className="w-full"
                  icon={<MessageCircle className="size-4" />}
                >
                  Message the owner
                </AnchorButton>
              </div>
            </div>
          </div>

          <div className="border border-garage-700 bg-garage-900">
            <div className="hazard-rule opacity-60" />
            <div className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="label-eyebrow">Admin</p>
                  <h2 className="mt-1 font-display text-2xl">{settings.adminName}</h2>
                </div>
                <DutyPill status={admin?.status ?? 'offline'} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-garage-300">
                Payment checks, delivery, order status, and file support.
              </p>
              <p className="mt-4 font-mono text-sm text-offwhite">{displayPhone(settings.adminWhatsapp)}</p>
              <div className="mt-4">
                <AnchorButton
                  href={waLink(settings.adminWhatsapp, 'Hi Sewalow Garage, I need help with an order.')}
                  variant="secondary"
                  className="w-full"
                  icon={<MessageCircle className="size-4" />}
                >
                  Message the admin
                </AnchorButton>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="border border-garage-700 bg-garage-900 p-5">
            <Clock className="size-4 text-orange" />
            <p className="mt-2 text-sm text-offwhite">Reply window</p>
            <p className="mt-1 text-xs leading-relaxed text-garage-300">
              Usually under three hours during duty hours. Off-hours messages are answered the next day.
            </p>
          </div>
          <div className="border border-garage-700 bg-garage-900 p-5">
            <ShieldCheck className="size-4 text-amber" />
            <p className="mt-2 text-sm text-offwhite">Have an order already?</p>
            <p className="mt-1 text-xs leading-relaxed text-garage-300">
              Include the order code. It saves a round trip and lets the admin pull up the payment state.
            </p>
          </div>
          <div className="border border-garage-700 bg-garage-900 p-5">
            <MessagesSquare className="size-4 text-orange" />
            <p className="mt-2 text-sm text-offwhite">Prefer a group?</p>
            <p className="mt-1 text-xs leading-relaxed text-garage-300">
              Discord is where previews and restock chatter happen. The WhatsApp channel is announcements only.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border border-garage-700 bg-garage-900 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-offwhite">Looking for a specific order?</p>
            <p className="mt-1 text-xs text-garage-400">Track it with the code from your confirmation.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkButton to="/track" variant="secondary" size="sm">
              Track an order
            </LinkButton>
            <LinkButton to="/track-request" variant="secondary" size="sm">
              Track a request
            </LinkButton>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 border border-garage-800 px-4 py-3">
          <Mail className="size-3.5 text-garage-500" />
          <p className="text-xs text-garage-400">
            No email support. WhatsApp is the only channel the garage monitors.
          </p>
        </div>
      </Section>
    </>
  )
}
