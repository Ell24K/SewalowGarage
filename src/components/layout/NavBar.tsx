import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, X, MessagesSquare } from 'lucide-react'
import { cn } from '../../lib/format'
import { useSite } from '../../context/SiteContext'

const links = [
  { to: '/', label: 'Home' },
  { to: '/store', label: 'Store' },
  { to: '/custom-request', label: 'Custom Request' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
]

export function NavBar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const { settings } = useSite()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-colors',
        scrolled ? 'border-garage-700 bg-garage-950/95 backdrop-blur-sm' : 'border-transparent bg-garage-950',
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center gap-6 px-5 sm:px-8 lg:px-12">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Sewalow Garage home">
          <video
            src={`${import.meta.env.BASE_URL}logo.mp4`}
            autoPlay
            loop
            muted
            playsInline
            className="size-9 shrink-0 object-cover"
          />
          <span className="leading-none">
            <span className="block font-display text-lg uppercase tracking-[0.06em] text-offwhite">Sewalow</span>
            <span className="block font-mono text-[9px] uppercase tracking-[0.34em] text-garage-500">Garage</span>
          </span>
        </Link>

        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                cn(
                  'px-3 py-2 text-sm transition-colors',
                  isActive ? 'text-orange' : 'text-garage-200 hover:text-offwhite',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {settings?.discordUrl ? (
            <a
              href={settings.discordUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="hidden text-garage-300 transition-colors hover:text-offwhite sm:block"
              aria-label="Discord server"
            >
              <MessagesSquare className="size-4" />
            </a>
          ) : null}
          <Link
            to="/store"
            className="hidden h-9 items-center bg-garage-800 px-4 text-sm text-offwhite transition-colors hover:bg-garage-700 md:inline-flex"
          >
            Browse store
          </Link>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="grid size-9 place-items-center border border-garage-700 text-garage-200 md:hidden"
            aria-expanded={open}
            aria-label="Toggle navigation"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-garage-700 bg-garage-950 md:hidden">
          <nav className="flex flex-col px-5 py-2" aria-label="Mobile">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'border-b border-garage-800 py-3 text-sm last:border-0',
                    isActive ? 'text-orange' : 'text-garage-200',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  )
}
