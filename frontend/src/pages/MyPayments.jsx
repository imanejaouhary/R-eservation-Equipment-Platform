import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { reservationApi } from '../api/reservationApi'
import { paymentApi } from '../api/paymentApi'
import { equipmentApi } from '../api/equipmentApi'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import { getEquipmentImage } from '../data/equipmentAssets'
import {
  Calendar,
  Loader2,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Receipt,
  Tractor,
  CreditCard,
  Banknote,
  Building2,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'

function formatDate(dateStr) {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'd MMM yyyy')
  } catch {
    return dateStr
  }
}

const PAYMENT_STATUS_CONFIG = {
  SUCCESS: {
    label: 'Success',
    classes: 'bg-[#EDF7F0] text-[#1B6B3A]',
    icon: <CheckCircle2 size={12} />,
  },
  FAILED: {
    label: 'Failed',
    classes: 'bg-red-50 text-red-700',
    icon: <XCircle size={12} />,
  },
  PENDING: {
    label: 'Pending',
    classes: 'bg-amber-50 text-amber-700',
    icon: <Clock size={12} />,
  },
}

const METHOD_LABEL = {
  CARD: { label: 'Credit Card', icon: <CreditCard size={13} /> },
  CASH: { label: 'Cash', icon: <Banknote size={13} /> },
  VIREMENT: { label: 'Virement', icon: <Building2 size={13} /> },
}

function PaymentStatusBadge({ status }) {
  const cfg = PAYMENT_STATUS_CONFIG[status] ?? PAYMENT_STATUS_CONFIG.PENDING
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${cfg.classes}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  )
}

/**
 * MyPayments fetches the user's reservations, then for each one that has
 * a known payment (confirmed or otherwise), loads the payment details.
 * This avoids inventing an endpoint that doesn't exist on the backend.
 */
export default function MyPayments() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!currentUser?.id) {
      setLoading(false)
      return
    }
    setLoading(true)

    Promise.all([
      reservationApi.getReservationsByUser(currentUser.id),
      equipmentApi.getEquipments({ size: 200 }).catch(() => ({ data: [] })),
    ])
      .then(async ([res, eqRes]) => {
        const reservations = Array.isArray(res.data)
          ? res.data
          : res.data?.content ?? []

        const eqList = Array.isArray(eqRes.data)
          ? eqRes.data
          : eqRes.data?.content ?? []
        const eqMap = Object.fromEntries(eqList.map((eq) => [eq.id, eq]))

        // For each reservation, try to fetch its payments
        const enriched = await Promise.allSettled(
          reservations.map(async (reservation) => {
            const equipment = eqMap[reservation.equipmentId] || reservation.equipment
            try {
              const pRes = await paymentApi.getPaymentsByReservation(reservation.id)
              const payments = Array.isArray(pRes.data)
                ? pRes.data
                : pRes.data?.content ?? []
              return { ...reservation, equipment, payments }
            } catch {
              return { ...reservation, equipment, payments: [] }
            }
          })
        )

        // Flatten into a list of payment rows (payments + completed/confirmed reservations)
        const rows = []
        enriched.forEach((result) => {
          if (result.status !== 'fulfilled') return
          const reservation = result.value
          if (reservation.payments && reservation.payments.length > 0) {
            reservation.payments.forEach((payment) => {
              rows.push({ reservation, payment })
            })
          } else if (
            reservation.status === 'CONFIRMED' ||
            reservation.status === 'COMPLETED'
          ) {
            rows.push({ reservation, payment: null })
          }
        })

        setItems(rows)
      })
      .catch(() => {
        setError(
          'Could not load payment history. Make sure the backend API Gateway (port 8080) is running.'
        )
      })
      .finally(() => setLoading(false))
  }, [currentUser?.id])

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-gray-900">
              My Payments
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              History of your agricultural equipment bookings &amp; payments
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
          >
            + New booking
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-[#1B6B3A]" size={32} />
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="flex items-start gap-3 bg-white border border-red-200 text-red-700 rounded-2xl p-5 shadow-2xs">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Connection unavailable</p>
              <p className="text-xs text-gray-600 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && items.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-200/90 p-12 text-center shadow-2xs">
            <div className="w-12 h-12 rounded-2xl bg-[#EDF7F0] text-[#1B6B3A] flex items-center justify-center mx-auto mb-3">
              <Receipt size={24} />
            </div>
            <h3 className="font-display text-lg font-bold text-gray-900">No payments yet</h3>
            <p className="text-xs text-gray-500 mt-1 mb-5">
              Your payment history will appear here after you complete a booking.
            </p>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              Explore machines
            </button>
          </div>
        )}

        {/* Payment list */}
        {!loading && !error && items.length > 0 && (
          <div className="space-y-3">
            {items.map(({ reservation, payment }, idx) => {
              const equipmentName =
                reservation.equipmentName ||
                reservation.equipment?.name ||
                `Equipment #${reservation.equipmentId ?? ''}`

              const imageUrl = getEquipmentImage(
                reservation.equipment || { category: reservation.equipmentCategory }
              )

              const paymentStatus = payment?.status ?? null
              const paymentMethod = payment?.paymentMethod ?? null
              const amount = payment?.amount ?? reservation.totalPrice ?? null
              const paymentId = payment?.id

              const methodInfo = METHOD_LABEL[paymentMethod]

              return (
                <div
                  key={payment?.id ?? `res-${reservation.id}-${idx}`}
                  className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs hover:shadow-md transition-shadow p-5"
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      {/* Equipment image */}
                      <img
                        src={imageUrl}
                        alt={equipmentName}
                        className="w-14 h-12 rounded-xl object-cover bg-gray-100 shrink-0"
                      />

                      <div className="flex-1 min-w-0">
                        {/* Equipment name + status */}
                        <div className="flex items-center gap-2.5 flex-wrap mb-2">
                          <span className="font-display font-bold text-gray-900 text-sm truncate">
                            {equipmentName}
                          </span>
                          {paymentStatus && (
                            <PaymentStatusBadge status={paymentStatus} />
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                          {/* Dates */}
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar size={13} className="text-[#1B6B3A] shrink-0" />
                            <div>
                              <div className="text-[11px] text-gray-400">Rental period</div>
                              <div className="font-semibold text-gray-900">
                                {formatDate(reservation.startDate)} →{' '}
                                {formatDate(reservation.endDate)}
                              </div>
                            </div>
                          </div>

                          {/* Payment method */}
                          {methodInfo && (
                            <div className="flex items-center gap-2 text-gray-600">
                              <span className="text-[#1B6B3A]">{methodInfo.icon}</span>
                              <div>
                                <div className="text-[11px] text-gray-400">Method</div>
                                <div className="font-semibold text-gray-900">
                                  {methodInfo.label}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Amount */}
                          <div>
                            <div className="text-[11px] text-gray-400">Total</div>
                            <div className="font-display font-extrabold text-[#1B6B3A] text-sm">
                              {amount != null
                                ? `${Number(amount).toLocaleString('fr-FR', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })} DH`
                                : '—'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Checkout button for PENDING reservations without payment */}
                      {!paymentId && reservation.status === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => navigate(`/checkout/${reservation.id}`)}
                          className="inline-flex items-center gap-1 bg-[#1B6B3A] hover:bg-[#15572F] text-white font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          Pay now
                        </button>
                      )}

                      {/* View receipt button */}
                      {paymentId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/payments/${paymentId}`)}
                          className="inline-flex items-center gap-1 text-[#1B6B3A] hover:text-[#15572F] hover:bg-[#EDF7F0] border border-[#1B6B3A]/30 font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <Receipt size={13} />
                          View receipt
                        </button>
                      )}

                      {/* Machine link */}
                      {reservation.equipmentId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/equipments/${reservation.equipmentId}`)}
                          className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700 font-semibold text-xs transition-colors cursor-pointer"
                        >
                          <Tractor size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Layout>
  )
}
