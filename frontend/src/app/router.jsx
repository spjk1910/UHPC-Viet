import { useEffect, useLayoutEffect, useState } from 'react'
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'

import { APP_ROUTES } from '../config/appRoutes'
import { MainLayout } from '../layouts/MainLayout'

import HomePage from '../pages/HomePage'
import AboutPage from '../pages/AboutPage'
import NotFoundPage from '../pages/NotFoundPage'
import CataloguePage from '../pages/CataloguePage'
import PrivacyPolicyPage from '../pages/PrivacyPolicyPage'

import ProductsPage from '../features/products/pages/ProductsPage'
import ProductDetailPage from '../features/products/pages/ProductDetailPage'
import ContactPage from '../features/contact/pages/ContactPage'
import ProjectsPage from '../features/projects/pages/ProjectsPage'
import AdminSignInPage from '../features/admin/pages/AdminSignInPage'
import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage'
import AdminRoute from '../features/admin/components/AdminRoute'
import { ADMIN_SESSION_TIMEOUT_MS } from '../features/admin/services/adminService'

function ScrollToTop() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  return null
}

function AdminSessionExpiredNotice() {
  const navigate = useNavigate()
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    let timeoutId
    let expiresAt

    function clearTimer() {
      window.clearTimeout(timeoutId)
      timeoutId = undefined
    }

    function showNotice() {
      clearTimer()
      expiresAt = undefined
      setIsVisible(true)
    }

    function startTimer() {
      clearTimer()
      expiresAt = Date.now() + ADMIN_SESSION_TIMEOUT_MS
      setIsVisible(false)
      timeoutId = window.setTimeout(showNotice, ADMIN_SESSION_TIMEOUT_MS)
    }

    function endSession() {
      clearTimer()
      expiresAt = undefined
      setIsVisible(false)
    }

    function checkExpiry() {
      if (expiresAt !== undefined && Date.now() >= expiresAt) {
        showNotice()
      }
    }

    window.addEventListener('admin-session-expired', showNotice)
    window.addEventListener('admin-session-active', startTimer)
    window.addEventListener('admin-session-ended', endSession)
    window.addEventListener('focus', checkExpiry)
    document.addEventListener('visibilitychange', checkExpiry)

    return () => {
      clearTimer()
      window.removeEventListener('admin-session-expired', showNotice)
      window.removeEventListener('admin-session-active', startTimer)
      window.removeEventListener('admin-session-ended', endSession)
      window.removeEventListener('focus', checkExpiry)
      document.removeEventListener('visibilitychange', checkExpiry)
    }
  }, [])

  if (!isVisible) return null

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed right-4 top-4 z-[100] max-w-sm rounded-lg bg-red-700 p-4 text-white shadow-xl"
    >
      <p className="text-sm font-semibold">Phiên quản trị đã hết hạn.</p>
      <button
        type="button"
        onClick={() => {
          setIsVisible(false)
          navigate(APP_ROUTES.admin, { replace: true })
        }}
        className="mt-3 rounded-md bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Đăng nhập lại
      </button>
    </div>
  )
}

export function AppRouter() {
  return (
    <>
      <ScrollToTop />
      <AdminSessionExpiredNotice />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path={APP_ROUTES.home} element={<HomePage />} />
          <Route path={APP_ROUTES.about} element={<AboutPage />} />
          <Route path={APP_ROUTES.products} element={<ProductsPage />} />
          <Route path={APP_ROUTES.productDetail} element={<ProductDetailPage />} />
          <Route path={APP_ROUTES.projects} element={<ProjectsPage/>} />
          <Route path={APP_ROUTES.catalogue} element={<CataloguePage/>} />
          <Route path={APP_ROUTES.contact} element={<ContactPage />} />
          <Route path={APP_ROUTES.privacyPolicy} element={<PrivacyPolicyPage />} />
        </Route>

        <Route path={APP_ROUTES.admin} element={<AdminSignInPage />} />
        <Route
          path={APP_ROUTES.adminDashboard}
          element={
            <AdminRoute>
              <AdminDashboardPage />
            </AdminRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}