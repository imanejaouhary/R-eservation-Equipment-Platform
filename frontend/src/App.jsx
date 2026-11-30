import { Component } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import Home from './pages/Home'
import EquipmentDetail from './pages/EquipmentDetail'
import MyReservations from './pages/MyReservations'
import Checkout from './pages/Checkout'
import PaymentReceipt from './pages/PaymentReceipt'
import MyPayments from './pages/MyPayments'
import MyEquipments from './pages/equipment/MyEquipments'
import AddEquipment from './pages/equipment/AddEquipment'
import EditEquipment from './pages/equipment/EditEquipment'
import { getEffectiveAgencyOwnerId } from './utils/devAgency'

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';





import ProfilePage from './pages/ProfilePage';
import AdminUsersPage from './pages/AdminUsersPage';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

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

function FallbackRedirect() {
  const { currentUser } = useAuth()
  if (currentUser) {
    return (
      <Navigate
        to={currentUser.role === 'ADMIN' ? '/admin/users' : '/profile'}
        replace
      />
    )
  }
  return <Navigate to="/login" replace />
}

export default function App() {
  const agencyOwnerId = getEffectiveAgencyOwnerId()

  return (
    <ThemeProvider>
      <BrowserRouter>
        <ErrorBoundary>
          <Routes>
            {/* ── Public / Farmer Routes (Ziyad) ── */}
            <Route path="/" element={<Home />} />
            <Route path="/equipments/:id" element={<EquipmentDetail />} />
            <Route path="/my-reservations" element={<MyReservations />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* ── Authenticated User / Admin Routes ── */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <Navigate to="/admin/users" replace />
                </ProtectedRoute>
              }
            />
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
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />

            {/* ── Payment Routes ── */}
            <Route path="/checkout/:reservationId" element={<Checkout />} />
            <Route path="/payments/:id" element={<PaymentReceipt />} />
            <Route path="/my-payments" element={<MyPayments />} />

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
                <ProtectedRoute allowedRoles={['AGENCY', 'ADMIN']}>
                  <AddEquipmentRoute fallbackOwnerId={agencyOwnerId} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agency/equipments/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['AGENCY', 'ADMIN']}>
                  <EditEquipmentRoute fallbackOwnerId={agencyOwnerId} />
                </ProtectedRoute>
              }
            />

            {/* ── 404 Catch-all ── */}
            <Route path="*" element={<FallbackRedirect />} />
          </Routes>
        </ErrorBoundary>
      </BrowserRouter>
    </ThemeProvider>
  )
}
