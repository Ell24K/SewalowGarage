import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { NavBar } from '../components/layout/NavBar'
import { Footer } from '../components/layout/Footer'

export function PublicLayout() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  return (
    <div className="flex min-h-dvh flex-col bg-garage-950">
      <NavBar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
