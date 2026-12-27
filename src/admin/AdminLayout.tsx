import { NavLink, Outlet, Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Bell,
  CalendarClock,
  ClipboardList,
  Disc3,
  FileBarChart,
  FolderTree,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquare,
  Music,
  Package,
  Pause,
  Play,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useSite } from '../context/SiteContext'
import { cn } from '../lib/format'
import { DutyToggle } from './components/DutyToggle'
import { expireStaleOrders } from '../lib/checkout'
import { useMusic } from './context/MusicContext'

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/requests', label: 'Requests', icon: MessageSquare },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/roles-categories', label: 'Roles & Categories', icon: FolderTree, roles: ['owner', 'admin'] },
  { to: '/admin/music', label: 'Music Station', icon: Music },
  { to: '/admin/catalog', label: 'Components', icon: SlidersHorizontal },
  { to: '/admin/faq', label: 'FAQ', icon: ListChecks },
  { to: '/admin/announcements', label: 'Announcements', icon: Bell },
  { to: '/admin/reports', label: 'Reports', icon: FileBarChart },
  { to: '/admin/duty', label: 'Duty', icon: CalendarClock },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export function AdminLayout() {
  const { profile, signOut } = useAuth()
  const { settings } = useSite()
  const { currentTrack, playing, togglePlay } = useMusic()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    void expireStaleOrders().catch(() => undefined)
  }, [])

  const initials = useMemo(() => {
    if (!profile) return 'SG'
    return profile.displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
  }, [profile])

  const visibleNav = useMemo(
    () =>
      navItems.filter((item) => {
        if (!item.roles) return true
        return profile ? item.roles.includes(profile.role) : false
      }),
    [profile],
  )

  return (
    <div className="min-h-dvh bg-garage-950">
      <header className="sticky top-0 z-30 border-b border-garage-700 bg-garage-950/95 backdrop-blur-sm">
        <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="grid size-8 place-items-center border border-garage-700 text-garage-200 lg:hidden"
            aria-label="Toggle admin menu"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>

          <Link to="/admin" className="flex items-center gap-2">
            <video
              src={`${import.meta.env.BASE_URL}logo.mp4`}
              autoPlay
              loop
              muted
              playsInline
              className="size-7 shrink-0 object-cover"
            />
            <span className="font-display text-sm uppercase tracking-[0.1em] text-offwhite">Garage admin</span>
          </Link>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {currentTrack ? (
              <div className="hidden items-center gap-2 border border-garage-700 bg-garage-900 px-2.5 py-1 md:flex">
                <Disc3 className={cn('size-3.5 text-orange', playing ? 'animate-spin' : '')} />
                <Link to="/admin/music" className="max-w-32 truncate text-xs text-garage-200 hover:text-amber">
                  {currentTrack.title}
                </Link>
                <button
                  type="button"
                  onClick={togglePlay}
                  className="text-amber hover:text-orange"
                  aria-label={playing ? 'Pause music' : 'Play music'}
                >
                  {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                </button>
              </div>
            ) : null}

            {profile ? <DutyToggle compact /> : null}
            <Link to="/" className="hidden items-center gap-1.5 text-xs text-garage-400 hover:text-offwhite sm:flex">
              <ArrowLeft className="size-3.5" /> Storefront
            </Link>
            <div className="flex items-center gap-2 border-l border-garage-700 pl-2 sm:pl-3">
              <span className="grid size-7 place-items-center bg-garage-800 font-mono text-[10px] text-amber">
                {initials}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-xs text-offwhite">{profile?.displayName}</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-garage-500">
                  {profile?.role} · @{profile?.username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="grid size-7 place-items-center text-garage-400 hover:text-signal-red"
                aria-label="Sign out"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside
          className={cn(
            'fixed inset-y-14 left-0 z-20 w-56 overflow-y-auto border-r border-garage-700 bg-garage-950 transition-transform lg:sticky lg:top-14 lg:h-[calc(100dvh-3.5rem)] lg:translate-x-0',
            open ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <nav className="flex flex-col gap-0.5 p-2">
            {visibleNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 px-3 py-2 text-sm transition-colors',
                    isActive ? 'bg-garage-800 text-orange' : 'text-garage-300 hover:bg-garage-900 hover:text-offwhite',
                  )
                }
              >
                <item.icon className="size-4" strokeWidth={1.75} />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mx-2 mb-3 mt-2 border border-garage-800 p-3">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-garage-500">Shop</p>
            <p className="mt-1 text-xs text-offwhite">
              {settings?.shopOpen ? 'Open for orders' : 'Orders closed'}
            </p>
            <Link to="/admin/settings" className="mt-1 inline-block text-[11px] text-amber hover:text-orange">
              Change in settings
            </Link>
          </div>
        </aside>

        {open ? (
          <button
            type="button"
            className="fixed inset-0 top-14 z-10 bg-black/50 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close admin menu"
          />
        ) : null}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
