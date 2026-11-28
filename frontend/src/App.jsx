import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import EquipmentDetail from './pages/EquipmentDetail'
import MyReservations from './pages/MyReservations'
import Checkout from './pages/Checkout'
import PaymentReceipt from './pages/PaymentReceipt'
import MyPayments from './pages/MyPayments'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/equipments/:id" element={<EquipmentDetail />} />
        <Route path="/my-reservations" element={<MyReservations />} />
        {/* Payment routes */}
        <Route path="/checkout/:reservationId" element={<Checkout />} />
        <Route path="/payments/:id" element={<PaymentReceipt />} />
        <Route path="/my-payments" element={<MyPayments />} />
      </Routes>
    </BrowserRouter>
  )
}
