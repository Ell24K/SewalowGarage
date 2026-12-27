import { Link } from 'react-router-dom'
import { MessageCircle, MessagesSquare, ArrowUpRight } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import { displayPhone } from '../../lib/phone'

const columns = [
  {
    title: 'Shop',
    links: [
      { to: '/store', label: 'All products' },
      { to: '/store?category=samp_skins', label: 'SA-MP skins' },
      { to: '/store?category=tools', label: 'Tools' },
      { to: '/store?category=other', label: 'Other things' },
    ],
  },
  {
    title: 'Workshop',
    links: [
      { to: '/custom-request', label: 'Custom request' },
      { to: '/about', label: 'About the garage' },
      { to: '/faq', label: 'FAQ' },
      { to: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Orders',
    links: [
      { to: '/track', label: 'Track an order' },
      { to: '/track-request', label: 'Track a request' },
      { to: '/terms', label: 'Terms of service' },
      { to: '/privacy', label: 'Privacy' },
    ],
  },
]

export function Footer() {
  const { settings } = useSite()
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-garage-700 bg-garage-950">
      <div className="mx-auto w-full max-w-[1180px] px-5 py-12 sm:px-8 lg:px-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <div className="flex items-center gap-2.5">
              <video
                src={`${import.meta.env.BASE_URL}logo.mp4`}
                autoPlay
                loop
                muted
                playsInline
                className="size-9 shrink-0 object-cover"
              />
              <span className="leading-none">
                <span className="block font-display text-lg uppercase tracking-[0.06em]">Sewalow</span>
                <span className="block font-mono text-[9px] uppercase tracking-[0.34em] text-garage-500">Garage</span>
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-garage-300">
              {settings?.aboutShort ||
                'SA-MP character skins, modding tools, and custom commissions from a two-person workshop.'}
            </p>
            <div className="mt-5 space-y-2 text-sm">
              {settings?.ownerWhatsapp ? (
                <a
                  href={`https://wa.me/${settings.ownerWhatsapp}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-2 text-garage-200 transition-colors hover:text-amber"
                >
                  <MessageCircle className="size-3.5" />
                  {settings.ownerName} · {displayPhone(settings.ownerWhatsapp)}
                </a>
              ) : null}
              {settings?.adminWhatsapp ? (
                <a
                  href={`https://wa.me/${settings.adminWhatsapp}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-2 text-garage-200 transition-colors hover:text-amber"
                >
                  <MessageCircle className="size-3.5" />
                  {settings.adminName} · {displayPhone(settings.adminWhatsapp)}
                </a>
              ) : null}
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <p className="label-eyebrow mb-3">{column.title}</p>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-sm text-garage-300 transition-colors hover:text-offwhite">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-garage-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-garage-500">
            © {year} Sewalow Garage. Files are sold under a single-server license.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {settings?.discordUrl ? (
              <a
                href={settings.discordUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="flex items-center gap-1.5 text-sm text-garage-300 transition-colors hover:text-offwhite"
              >
                <MessagesSquare className="size-3.5" />
                Discord
              </a>
            ) : null}
            {settings?.whatsappChannelUrl ? (
              <a
                href={settings.whatsappChannelUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="flex items-center gap-1.5 text-sm text-garage-300 transition-colors hover:text-offwhite"
              >
                <ArrowUpRight className="size-3.5" />
                WhatsApp channel
              </a>
            ) : null}
            <Link to="/admin" className="text-sm text-garage-500 transition-colors hover:text-garage-200">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
