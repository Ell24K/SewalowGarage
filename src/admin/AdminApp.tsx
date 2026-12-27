import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/ui/Layout'
import { AdminLayout } from './AdminLayout'
import { AdminLogin } from './pages/AdminLogin'
import { OverviewPage } from './pages/OverviewPage'
import { ProductsPage } from './pages/ProductsPage'
import { OrdersPage } from './pages/OrdersPage'
import { RequestsPage } from './pages/RequestsPage'
import { DutyPage } from './pages/DutyPage'
import { SettingsPage } from './pages/SettingsPage'
import { AnnouncementsPage } from './pages/AnnouncementsPage'
import { ReportsPage } from './pages/ReportsPage'
import { CatalogPage, AdminFaqPage } from './pages/CatalogPage'
import { RolesCategoriesPage } from './pages/RolesCategoriesPage'
import { MusicStationPage } from './pages/MusicStationPage'
import { MusicProvider } from './context/MusicContext'

export default function AdminApp() {
  const { profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-garage-950">
        <Spinner label="Checking session" />
      </div>
    )
  }

  if (!profile) {
    return <AdminLogin />
  }

  return (
    <MusicProvider>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="requests" element={<RequestsPage />} />
          <Route path="roles-categories" element={<RolesCategoriesPage />} />
          <Route path="music" element={<MusicStationPage />} />
          <Route path="catalog" element={<CatalogPage />} />
          <Route path="faq" element={<AdminFaqPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="duty" element={<DutyPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </MusicProvider>
  )
}
