import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { reservationApi } from '../api/reservationApi'
import { paymentApi } from '../api/paymentApi'
import { equipmentApi } from '../api/equipmentApi'
import { markEquipmentBooked } from '../utils/equipmentApprovals'
import Layout from '../components/Layout'
import { getEquipmentImage } from '../data/equipmentAssets'
import {
  Calendar,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Banknote,
  Building2,
  ChevronRight,
  RotateCcw,
  Tractor,
  ShieldCheck,
} from 'lucide-react'
import { format, parseISO, differenceInCalendarDays } from 'date-fns'

function formatDate(dateStr) {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'd MMM yyyy')
  } catch {
    return dateStr
  }
}

function formatDateShort(dateStr) {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'd MMM')
  } catch {
    return dateStr
  }
}

function countDays(start, end) {
  if (!start || !end) return 0
  try {
    return Math.max(1, differenceInCalendarDays(parseISO(end), parseISO(start)) + 1)
  } catch {
    return 0
  }
}

const PAYMENT_METHOD_OPTIONS = [
  {
    value: 'CARD',
    label: 'Credit Card',
    emoji: '💳',
    description: 'Visa, Mastercard, etc.',
  },
  {
    value: 'CASH',
    label: 'Cash',
    emoji: '💵',
    description: 'Pay on delivery',
  },
  {
    value: 'VIREMENT',
    label: 'Virement',
    emoji: '🏦',
    description: 'Bank transfer',
  },
]

export default function Checkout() {
  const { reservationId } = useParams()
  const navigate = useNavigate()

  const [reservation, setReservation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  useEffect(() => {
    if (!reservationId) return
    setLoading(true)
    reservationApi
      .getReservationDetails(reservationId)
      .then((res) => {
        const data = res.data
        const core = data?.reservation ?? data
        setReservation({
          ...core,
          user: data?.user ?? core?.user,
          equipment: data?.equipment ?? core?.equipment,
        })
      })
      .catch(() =>
        setError(
          'Could not load reservation details. Make sure the backend is running (port 8080).'
        )
      )
      .finally(() => setLoading(false))
  }, [reservationId])

  // Derived price breakdown
  const days = countDays(reservation?.startDate, reservation?.endDate)
  const pricePerDay = reservation?.pricePerDay ?? reservation?.equipment?.pricePerDay ?? 0
  const equipmentCost = pricePerDay * days
  const operatorCost = reservation?.operatorCost ?? (reservation?.withOperator ? 180 * days : 0)
  const deliveryCost = reservation?.deliveryCost ?? (reservation?.withDelivery ? 95 : 0)
  const subtotal = reservation?.subtotal ?? (equipmentCost + operatorCost + deliveryCost)
  const serviceFee = reservation?.serviceFee ?? Math.round(subtotal * 0.15)
  const total = reservation?.totalPrice ?? (subtotal + serviceFee)

  const dateLabel =
    reservation?.startDate && reservation?.endDate
      ? `${formatDateShort(reservation.startDate)} – ${formatDateShort(reservation.endDate)}`
      : '—'

  const equipmentName =
    reservation?.equipmentName ||
    reservation?.equipment?.name ||
    `Equipment #${reservation?.equipmentId ?? ''}`

  const equipmentImageUrl =
    reservation?.equipment?.imageUrl ||
    reservation?.equipmentImageUrl ||
    getEquipmentImage(reservation?.equipment || { category: reservation?.equipmentCategory })

  const handleConfirm = async () => {
    if (!paymentMethod) {
      setSubmitError('Please select a payment method before confirming.')
      return
    }
    setSubmitting(true)
    setSubmitError(null)

    try {
      await paymentApi.confirmReservation(reservationId, { paymentMethod })

      const eqId = reservation?.equipmentId || reservation?.equipment?.id
      if (eqId) {
        markEquipmentBooked(eqId)
        try {
          await equipmentApi.updateAvailability(eqId, false)
        } catch {
          // ignore if client role is not permitted to patch equipment directly
        }
      }

      // confirmReservation returns the updated Reservation (whose .id is reservationId, not paymentId).
      // Fetch the real payment record created for this reservation:
      try {
        const paymentsRes = await paymentApi.getPaymentsByReservation(reservationId)
        const payments = Array.isArray(paymentsRes.data)
          ? paymentsRes.data
          : paymentsRes.data?.content ?? []
        const latest = payments[payments.length - 1]
        if (latest?.id) {
          navigate(`/payments/${latest.id}`)
          return
        }
      } catch {
        // fallback below
      }
      navigate('/my-payments')
    } catch (err) {
      const status = err.response?.data?.status
      if (status === 'FAILED') {
        setSubmitError('Payment failed. Please try a different payment method or contact support.')
      } else if (status === 'PENDING') {
        setSubmitError(
          'Payment is pending. You will be notified once it is processed. Check My Payments for updates.'
        )
      } else {
        const msg =
          err.response?.data?.message ||
          (typeof err.response?.data === 'string' ? err.response.data : null) ||
          err.response?.data?.error
        setSubmitError(
          msg || 'Reservation confirmation failed. Please try again or contact support.'
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  // ── Loading skeleton ──
  if (loading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 rounded-xl w-48" />
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <div className="lg:col-span-3 space-y-4">
                <div className="bg-white rounded-2xl border border-gray-200 h-48" />
                <div className="bg-white rounded-2xl border border-gray-200 h-56" />
              </div>
              <div className="lg:col-span-2">
                <div className="bg-white rounded-2xl border border-gray-200 h-72" />
              </div>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  // ── API error ──
  if (error) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-start gap-3 bg-white border border-red-200 text-red-700 rounded-2xl p-5 shadow-2xs">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Unable to load reservation</p>
              <p className="text-xs text-gray-600 mt-0.5">{error}</p>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Page header */}
        <div className="mb-6">
          <h1 className="font-display text-2xl font-extrabold text-gray-900">
            Confirm your booking
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Reservation #{reservationId} · Select payment method and confirm
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          {/* ── LEFT: Equipment details + Payment method ── */}
          <div className="lg:col-span-3 space-y-4">
            {/* Equipment card */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
              {equipmentImageUrl && (
                <div className="relative h-44 overflow-hidden bg-gray-100">
                  <img
                    src={equipmentImageUrl}
                    alt={equipmentName}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#EDF7F0] text-[#1B6B3A] flex items-center justify-center shrink-0">
                    <Tractor size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-display font-bold text-gray-900 text-sm">
                      {equipmentName}
                    </h2>
                    {reservation?.equipmentCategory && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {reservation.equipmentCategory}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar size={14} className="text-[#1B6B3A] shrink-0" />
                    <div>
                      <div className="text-[11px] text-gray-400">Start date</div>
                      <div className="font-semibold text-gray-900">
                        {formatDate(reservation?.startDate)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar size={14} className="text-[#1B6B3A] shrink-0" />
                    <div>
                      <div className="text-[11px] text-gray-400">End date</div>
                      <div className="font-semibold text-gray-900">
                        {formatDate(reservation?.endDate)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <div>
                      <div className="text-[11px] text-gray-400">Duration</div>
                      <div className="font-semibold text-gray-900">
                        {days} {days === 1 ? 'day' : 'days'}
                      </div>
                    </div>
                  </div>
                  {pricePerDay > 0 && (
                    <div>
                      <div className="text-[11px] text-gray-400">Price / day</div>
                      <div className="font-semibold text-[#1B6B3A]">
                        €{pricePerDay.toLocaleString()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Payment method selector */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-5">
              <h3 className="font-display font-bold text-sm text-gray-900 mb-3">
                Payment method
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PAYMENT_METHOD_OPTIONS.map((opt) => {
                  const selected = paymentMethod === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(opt.value)
                        setSubmitError(null)
                      }}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-center transition-all cursor-pointer ${
                        selected
                          ? 'border-[#1B6B3A] bg-[#EDF7F0] shadow-sm'
                          : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <span className="text-2xl">{opt.emoji}</span>
                      {opt.value === 'CARD' && (
                        <CreditCard
                          size={18}
                          className={selected ? 'text-[#1B6B3A]' : 'text-gray-400'}
                        />
                      )}
                      {opt.value === 'CASH' && (
                        <Banknote
                          size={18}
                          className={selected ? 'text-[#1B6B3A]' : 'text-gray-400'}
                        />
                      )}
                      {opt.value === 'VIREMENT' && (
                        <Building2
                          size={18}
                          className={selected ? 'text-[#1B6B3A]' : 'text-gray-400'}
                        />
                      )}
                      <div>
                        <div
                          className={`text-xs font-bold ${
                            selected ? 'text-[#1B6B3A]' : 'text-gray-800'
                          }`}
                        >
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">{opt.description}</div>
                      </div>
                      {selected && (
                        <CheckCircle2 size={14} className="text-[#1B6B3A]" />
                      )}
                    </button>
                  )
                })}
              </div>

              {submitError && (
                <div className="flex items-start gap-2 bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 mt-4 text-xs">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT: Price summary + CTA ── */}
          <div className="lg:col-span-2 space-y-4 lg:sticky lg:top-20">
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-5">
              <h3 className="font-display font-bold text-sm text-gray-900 mb-4">
                Price summary
              </h3>

              <div className="space-y-2 text-xs">
                {pricePerDay > 0 && days > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>
                      €{pricePerDay.toLocaleString()} × {days}{' '}
                      {days === 1 ? 'day' : 'days'}
                    </span>
                    <span className="font-medium text-gray-900">
                      €{equipmentCost.toLocaleString()}
                    </span>
                  </div>
                )}
                {operatorCost > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Operator · {days} {days === 1 ? 'day' : 'days'}</span>
                    <span className="font-medium text-gray-900">
                      €{operatorCost.toLocaleString()}
                    </span>
                  </div>
                )}
                {deliveryCost > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Farm delivery</span>
                    <span className="font-medium text-gray-900">
                      €{deliveryCost.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Service fee (15%)</span>
                  <span className="font-medium text-gray-900">€{serviceFee.toLocaleString()}</span>
                </div>

                <div className="flex items-baseline justify-between pt-3 border-t border-gray-100 mt-2">
                  <div>
                    <div className="font-display font-bold text-sm text-gray-900">Total</div>
                    <div className="text-[10px] text-gray-400">VAT included</div>
                  </div>
                  <div className="font-display font-extrabold text-xl text-gray-900">
                    €{total.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* CTA button */}
              <button
                type="button"
                onClick={handleConfirm}
                disabled={submitting}
                className="w-full mt-4 bg-[#1B6B3A] hover:bg-[#15572F] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold text-sm py-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Confirming…
                  </>
                ) : (
                  <>
                    Reserve {dateLabel}
                    <ChevronRight size={16} />
                  </>
                )}
              </button>

              <p className="text-[11px] text-gray-400 text-center mt-2.5">
                You won&apos;t be charged until the owner confirms.
              </p>
            </div>

            {/* Insurance */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-4 flex items-start gap-2.5">
              <ShieldCheck size={16} className="text-[#1B6B3A] shrink-0 mt-0.5" />
              <p className="text-xs text-gray-600 leading-relaxed">
                Breakdown &amp; damage insurance included on every booking.
              </p>
            </div>

            {/* Free cancellation */}
            <div className="bg-[#FDF8EC] border border-[#F3E3BD] rounded-2xl p-4 flex items-start gap-2.5">
              <div className="w-6 h-6 rounded-full bg-[#F5E6C4] text-[#9A6B16] flex items-center justify-center shrink-0 mt-0.5">
                <RotateCcw size={12} />
              </div>
              <p className="text-xs text-gray-700 leading-relaxed">
                <span className="font-semibold text-gray-900">Free cancellation</span> up to 48h
                before pickup. Weather-related delays? Reschedule at no cost.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
