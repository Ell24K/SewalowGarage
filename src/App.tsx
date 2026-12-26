import { HashRouter, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { AuthProvider } from './context/AuthContext'
import { SiteProvider } from './context/SiteContext'
import { ToastProvider } from './context/ToastContext'
import { PublicLayout } from './layouts/PublicLayout'
import { Spinner } from './components/ui/Layout'
import HomePage from './pages/HomePage'
import StorePage from './pages/StorePage'
import ProductDetailPage from './pages/ProductDetailPage'
import CustomRequestPage from './pages/CustomRequestPage'
import RequestStatusPage from './pages/RequestStatusPage'
import TrackPage from './pages/TrackPage'
import TrackRequestPage from './pages/TrackRequestPage'
import OrderPage from './pages/OrderPage'
import AboutPage from './pages/AboutPage'
import FaqPage from './pages/FaqPage'
import ContactPage from './pages/ContactPage'
import ReviewsPage from './pages/ReviewsPage'
import { TermsPage, PrivacyPage } from './pages/LegalPages'
import NotFoundPage from './pages/NotFoundPage'

const AdminApp = lazy(() => import('./admin/AdminApp'))

export default function App() {
  return (
    <ToastProvider>
      <SiteProvider>
        <AuthProvider>
          <HashRouter>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/store" element={<StorePage />} />
                <Route path="/product/:slug" element={<ProductDetailPage />} />
                <Route path="/custom-request" element={<CustomRequestPage />} />
                <Route path="/request/:code" element={<RequestStatusPage />} />
                <Route path="/track" element={<TrackPage />} />
                <Route path="/track-request" element={<TrackRequestPage />} />
                <Route path="/order/:code" element={<OrderPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
              <Route
                path="/admin/*"
                element={
                  <Suspense fallback={<div className="min-h-dvh bg-garage-950"><Spinner label="Loading admin" /></div>}>
                    <AdminApp />
                  </Suspense>
                }
              />
            </Routes>
          </HashRouter>
        </AuthProvider>
      </SiteProvider>
    </ToastProvider>
  )
}
