import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { paymentApi } from '../api/paymentApi'
import { reservationApi } from '../api/reservationApi'
import Layout from '../components/Layout'
import { getEquipmentImage } from '../data/equipmentAssets'
import {
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  Download,
  ChevronLeft,
  Calendar,
  Receipt,
  Tractor,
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

const STATUS_CONFIG = {
  SUCCESS: {
    label: 'Payment successful',
    classes: 'bg-[#EDF7F0] text-[#1B6B3A] border-emerald-200',
    badgeClasses: 'bg-[#EDF7F0] text-[#1B6B3A]',
    icon: <CheckCircle2 size={14} />,
    headerIcon: <CheckCircle2 size={48} className="text-[#1B6B3A]" />,
    confirmed: true,
  },
  FAILED: {
    label: 'Payment failed',
    classes: 'bg-red-50 text-red-700 border-red-200',
    badgeClasses: 'bg-red-50 text-red-700',
    icon: <XCircle size={14} />,
    headerIcon: <XCircle size={48} className="text-red-500" />,
    confirmed: false,
  },
  PENDING: {
    label: 'Payment pending',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    badgeClasses: 'bg-amber-50 text-amber-700',
    icon: <Clock size={14} />,
    headerIcon: <Clock size={48} className="text-amber-500" />,
    confirmed: false,
  },
}

export default function PaymentReceipt() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    paymentApi
      .getPaymentById(id)
      .then(async (res) => {
        const paymentData = res.data
        if (paymentData?.reservationId) {
          try {
            const detRes = await reservationApi.getReservationDetails(
              paymentData.reservationId
            )
            const det = detRes.data
            setPayment({
              ...paymentData,
              reservation: det?.reservation ?? det,
              equipment: det?.equipment,
              user: det?.user,
            })
            return
          } catch {
            // still show payment receipt even if reservation details fail
          }
        }
        setPayment(paymentData)
      })
      .catch(() =>
        setError(
          'Could not load payment details. Make sure the backend is running (port 8080).'
        )
      )
      .finally(() => setLoading(false))
  }, [id])

  // ── Loading skeleton ──
  if (loading) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 rounded-xl w-32" />
            <div className="bg-white rounded-2xl border border-gray-200 h-96" />
          </div>
        </div>
      </Layout>
    )
  }

  // ── API error ──
  if (error) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-start gap-3 bg-white border border-red-200 text-red-700 rounded-2xl p-5 shadow-2xs">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Unable to load payment receipt</p>
              <p className="text-xs text-gray-600 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/my-payments')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B3A] hover:underline cursor-pointer"
          >
            <ChevronLeft size={15} />
            Back to My Payments
          </button>
        </div>
      </Layout>
    )
  }

  const statusKey = payment?.status ?? 'PENDING'
  const cfg = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.PENDING

  const equipmentName =
    payment?.equipment?.name ||
    payment?.equipmentName ||
    payment?.reservation?.equipmentName ||
    payment?.reservation?.equipment?.name ||
    `Equipment #${payment?.reservation?.equipmentId ?? ''}`

  const equipmentImageUrl =
    payment?.equipment?.imageUrl ||
    payment?.reservation?.equipment?.imageUrl ||
    payment?.equipmentImageUrl ||
    getEquipmentImage(
      payment?.equipment ||
        payment?.reservation?.equipment || {
          category: payment?.reservation?.equipmentCategory,
        }
    )

  const startDate = payment?.reservation?.startDate
  const endDate = payment?.reservation?.endDate
  const transactionId = payment?.transactionId
  const amount = payment?.amount
  const paymentMethod = payment?.paymentMethod

  const methodLabel = {
    CARD: '💳 Credit Card',
    CASH: '💵 Cash',
    VIREMENT: '🏦 Virement',
  }[paymentMethod] || paymentMethod || '—'

  return (
    <Layout>
      {/* Print-only styles */}
      <style>{`
        @media print {
          header, footer, .no-print { display: none !important; }
          body { background: white !important; }
          .print-card { box-shadow: none !important; border: 1px solid #e5e7eb !important; }
        }
      `}</style>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        {/* Back button */}
        <button
          type="button"
          onClick={() => navigate('/my-payments')}
          className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#1B6B3A] mb-5 transition-colors cursor-pointer"
        >
          <ChevronLeft size={16} />
          Back to My bookings
        </button>

        {/* Receipt card */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden print-card">
          {/* Header */}
          <div
            className={`px-6 pt-8 pb-6 text-center border-b border-gray-100 ${
              cfg.confirmed ? 'bg-[#F0FDF4]' : ''
            }`}
          >
            <div className="flex justify-center mb-3">{cfg.headerIcon}</div>
            {cfg.confirmed ? (
              <h1 className="font-display text-xl font-extrabold text-gray-900">
                Réservation confirmée!
              </h1>
            ) : (
              <h1 className="font-display text-xl font-extrabold text-gray-900">
                Payment {statusKey === 'FAILED' ? 'Failed' : 'Pending'}
              </h1>
            )}
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full mt-2 ${cfg.badgeClasses}`}
            >
              {cfg.icon}
              {cfg.label}
            </span>
          </div>

          {/* Equipment info */}
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center gap-4">
              {equipmentImageUrl && (
                <img
                  src={equipmentImageUrl}
                  alt={equipmentName}
                  className="w-20 h-16 rounded-xl object-cover bg-gray-100 shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Tractor size={14} className="text-[#1B6B3A] shrink-0" />
                  <span className="text-[11px] text-gray-500 uppercase tracking-wider font-semibold">
                    Equipment
                  </span>
                </div>
                <div className="font-display font-bold text-gray-900 text-sm truncate">
                  {equipmentName}
                </div>
              </div>
            </div>
          </div>

          {/* Details grid */}
          <div className="p-6 space-y-3 text-xs border-b border-gray-100">
            {(startDate || endDate) && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-500">
                  <Calendar size={14} className="text-[#1B6B3A]" />
                  Reservation dates
                </div>
                <div className="font-semibold text-gray-900">
                  {formatDate(startDate)} → {formatDate(endDate)}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-gray-500">
                <Receipt size={14} className="text-[#1B6B3A]" />
                Payment ID
              </div>
              <div className="font-semibold text-gray-900">#{id}</div>
            </div>

            {transactionId && (
              <div className="flex items-center justify-between">
                <div className="text-gray-500">Transaction ID</div>
                <div className="font-mono font-semibold text-gray-900 text-[11px]">
                  {transactionId}
                </div>
              </div>
            )}

            {paymentMethod && (
              <div className="flex items-center justify-between">
                <div className="text-gray-500">Payment method</div>
                <div className="font-semibold text-gray-900">{methodLabel}</div>
              </div>
            )}

            {amount != null && (
              <div className="flex items-baseline justify-between pt-3 border-t border-gray-100">
                <div className="font-display font-bold text-sm text-gray-900">Total paid</div>
                <div className="font-display font-extrabold text-xl text-[#1B6B3A]">
                  €{Number(amount).toLocaleString()}
                </div>
              </div>
            )}
          </div>

          {/* Non-confirmed notice */}
          {!cfg.confirmed && (
            <div
              className={`mx-6 my-4 flex items-start gap-2 rounded-xl p-3 border ${cfg.classes}`}
            >
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <p className="text-xs">
                {statusKey === 'FAILED'
                  ? 'This payment did not go through. Please try again or use a different payment method.'
                  : 'This payment is still being processed. You will be notified once it is confirmed.'}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="px-6 pb-6 flex flex-col sm:flex-row gap-3 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-[#1B6B3A] hover:bg-[#15572F] text-white font-semibold text-sm py-3 rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              <Download size={16} />
              Télécharger le reçu
            </button>
            <button
              type="button"
              onClick={() => navigate('/my-payments')}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 font-semibold text-sm py-3 rounded-xl transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} />
              My bookings
            </button>
          </div>
        </div>

        {/* AgriLoc branding for print */}
        <div className="hidden print:block mt-6 text-center text-xs text-gray-400">
          AgriLoc · Agricultural Equipment Rental Platform · {new Date().getFullYear()}
        </div>
      </div>
    </Layout>
  )
}
