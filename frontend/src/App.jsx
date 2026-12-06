import { Component } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import { FavoritesProvider } from './context/FavoritesContext'
import Home from './pages/Home'
import FavoritesPage from './pages/FavoritesPage'
import EquipmentDetail from './pages/EquipmentDetail'
import MyReservations from './pages/MyReservations'
import Checkout from './pages/Checkout'
import PaymentReceipt from './pages/PaymentReceipt'
import MyPayments from './pages/MyPayments'
import MyEquipments from './pages/equipment/MyEquipments'
import AddEquipment from './pages/equipment/AddEquipment'
import EditEquipment from './pages/equipment/EditEquipment'
import { getEffectiveAgencyOwnerId } from './utils/devAgency'

import VerifyEmailPage from './pages/VerifyEmailPage';
import LoginPage from './pages/LoginPage';





import ProfilePage from './pages/ProfilePage';
import RegisterPage from './pages/RegisterPage';
import AdminUsersPage from './pages/AdminUsersPage';
import UserDashboardPage from './pages/UserDashboardPage';
import AgencyDashboardPage from './pages/AgencyDashboardPage';
import AgencyPaymentsPage from './pages/AgencyPaymentsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminAccessPage from './pages/AdminAccessPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminTokenGatePage from './pages/AdminTokenGatePage';
import AdminReclamationsPage from './pages/AdminReclamationsPage';
import AdminApprovalsPage from './pages/AdminApprovalsPage';
import AdminPaymentsPage from './pages/AdminPaymentsPage';
import ReclamationsPage from './pages/ReclamationsPage';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import { getDashboardPathForRole } from './utils/roleRoutes';

// ── Lightweight Route Connector Components for Equipment Module ──

function ManageEquipmentsRoute({ fallbackOwnerId }) {
  const { currentUser } = useAuth()
  const effectiveOwnerId = currentUser?.id ?? fallbackOwnerId
  return <MyEquipments ownerId={effectiveOwnerId} />
}

function AddEquipmentRoute({ fallbackOwnerId }) {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const effectiveOwnerId = currentUser?.id ?? fallbackOwnerId
  return (
    <AddEquipment
      ownerId={effectiveOwnerId}
      onCancel={() => navigate('/equipments/manage')}
      onSuccess={() => navigate('/equipments/manage')}
    />
  )
}

function EditEquipmentRoute({ fallbackOwnerId }) {
  const { currentUser } = useAuth()
  const { id } = useParams()
  const navigate = useNavigate()
  const effectiveOwnerId = currentUser?.id ?? fallbackOwnerId
  return (
    <EditEquipment
      equipmentId={id}
      ownerId={effectiveOwnerId}
      onCancel={() => navigate('/equipments/manage')}
      onSuccess={() => navigate('/equipments/manage')}
    />
  )
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-md w-full text-center shadow-sm">
            <h1 className="text-xl font-bold text-gray-900 mb-2">Something went wrong</h1>
            <p className="text-sm text-gray-600 mb-5">
              An unexpected error occurred while rendering this page.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#1B6A2E] hover:bg-[#15572F] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Reload
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function RootOrFallbackRedirect() {
  const { currentUser, isAuthenticated } = useAuth()
  if (isAuthenticated) {
    return <Navigate to={getDashboardPathForRole(currentUser.role)} replace />
  }
  return <Navigate to="/login" replace />
}

export default function App() {
  const agencyOwnerId = getEffectiveAgencyOwnerId()

  return (
    <ThemeProvider>
      <FavoritesProvider>
        <BrowserRouter>
          <ErrorBoundary>
          <Routes>
            {/* ── Root & Public Auth Routes ── */}
            <Route path="/" element={<RootOrFallbackRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />

            {/* ── Authenticated Farmer / Client Routes (USER only) ── */}
            <Route
              path="/explore"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <Home />
                </ProtectedRoute>
              }
            />
            <Route
              path="/equipments/:id"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <EquipmentDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-reservations"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <MyReservations />
                </ProtectedRoute>
              }
            />
            <Route
              path="/favorites"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <FavoritesPage />
                </ProtectedRoute>
              }
            />

            {/* ── Authenticated User / Agency / Admin Dashboards & Profile ── */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <UserDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agency/dashboard"
              element={
                <ProtectedRoute allowedRoles={['AGENCY', 'ADMIN']}>
                  <AgencyDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agency/payments"
              element={
                <ProtectedRoute allowedRoles={['AGENCY', 'ADMIN']}>
                  <AgencyPaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reclamations"
              element={
                <ProtectedRoute allowedRoles={['USER', 'AGENCY']}>
                  <ReclamationsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/admin" element={<AdminAccessPage />} />
            <Route path="/agriloc-adm-9f3k7x2m" element={<AdminTokenGatePage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute adminOnly>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute adminOnly>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reclamations"
              element={
                <ProtectedRoute adminOnly>
                  <AdminReclamationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/approvals"
              element={
                <ProtectedRoute adminOnly>
                  <AdminApprovalsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute adminOnly>
                  <AdminPaymentsPage />
                </ProtectedRoute>
              }
            />

            {/* ── Payment Routes (USER only) ── */}
            <Route
              path="/checkout/:reservationId"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <Checkout />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payments/:id"
              element={
                <ProtectedRoute allowedRoles={['USER', 'AGENCY', 'ADMIN']}>
                  <PaymentReceipt />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-payments"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <MyPayments />
                </ProtectedRoute>
              }
            />

            {/* ── Equipment Management Routes (AGENCY & ADMIN) ── */}
            <Route
              path="/equipments/manage"
              element={
                <ProtectedRoute allowedRoles={['AGENCY', 'ADMIN']}>
                  <ManageEquipmentsRoute fallbackOwnerId={agencyOwnerId} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agency/equipments"
              element={
                <ProtectedRoute allowedRoles={['AGENCY', 'ADMIN']}>
                  <ManageEquipmentsRoute fallbackOwnerId={agencyOwnerId} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agency/equipments/new"
              element={
                <ProtectedRoute allowedRoles={['AGENCY', 'ADMIN']} requireVerifiedAgency>
                  <AddEquipmentRoute fallbackOwnerId={agencyOwnerId} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agency/equipments/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['AGENCY', 'ADMIN']} requireVerifiedAgency>
                  <EditEquipmentRoute fallbackOwnerId={agencyOwnerId} />
                </ProtectedRoute>
              }
            />

            {/* ── 404 Catch-all ── */}
            <Route path="*" element={<RootOrFallbackRedirect />} />
          </Routes>
          </ErrorBoundary>
        </BrowserRouter>
      </FavoritesProvider>
      <ThemedToaster />
    </ThemeProvider>
  )
}

function ThemedToaster() {
  const { theme } = useTheme()
  return <Toaster richColors position="top-right" theme={theme} closeButton />
}
