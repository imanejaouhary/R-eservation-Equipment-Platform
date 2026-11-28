import { BrowserRouter, Routes, Route, useNavigate, useParams } from 'react-router-dom'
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

// ── Lightweight Route Connector Components for Equipment Module ──

function AddEquipmentRoute({ ownerId }) {
  const navigate = useNavigate()
  return (
    <AddEquipment
      ownerId={ownerId}
      onCancel={() => navigate('/agency/equipments')}
    />
  )
}

function EditEquipmentRoute({ ownerId }) {
  const { id } = useParams()
  const navigate = useNavigate()
  return (
    <EditEquipment
      equipmentId={id}
      ownerId={ownerId}
      onCancel={() => navigate('/agency/equipments')}
    />
  )
}

export default function App() {
  // Temporary development resolver: reads strictly VITE_DEV_AGENCY_OWNER_ID in DEV mode only.
  // In production, returns null (cleanly displaying authentication requirement).
  // When Khadija integrates the User module, replace this with the authenticated agency user ID.
  const agencyOwnerId = getEffectiveAgencyOwnerId()

  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          {/* ── Public / Farmer Routes (Ziyad) ── */}
          <Route path="/" element={<Home />} />
          <Route path="/equipments/:id" element={<EquipmentDetail />} />
          <Route path="/my-reservations" element={<MyReservations />} />

          {/* ── Payment Routes ── */}
          <Route path="/checkout/:reservationId" element={<Checkout />} />
          <Route path="/payments/:id" element={<PaymentReceipt />} />
          <Route path="/my-payments" element={<MyPayments />} />

          {/* ── Agency Equipment Fleet Routes (Imane) ── */}
          <Route
            path="/agency/equipments"
            element={<MyEquipments ownerId={agencyOwnerId} />}
          />
          <Route
            path="/agency/equipments/new"
            element={<AddEquipmentRoute ownerId={agencyOwnerId} />}
          />
          <Route
            path="/agency/equipments/:id/edit"
            element={<EditEquipmentRoute ownerId={agencyOwnerId} />}
          />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
