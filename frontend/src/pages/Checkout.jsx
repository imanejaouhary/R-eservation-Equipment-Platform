import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { reservationApi } from '../api/reservationApi'
import { paymentApi } from '../api/paymentApi'
import { equipmentApi } from '../api/equipmentApi'
import { markEquipmentBooked } from '../utils/equipmentApprovals'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import { getEquipmentImage } from '../data/equipmentAssets'
import {
  Calendar,
  Clock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Banknote,
  Building2,
  ArrowRight,
  RotateCcw,
  Tractor,
  ShieldCheck,
  Lock,
  MapPin,
  Copy,
  Check,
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

function formatMoney(amount) {
  const num = Number(amount || 0)
  return `${num.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DH`
}

function formatCardNumber(val) {
  const digits = val.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(.{4})/g, '$1 ').trim()
}

function formatExpiry(val) {
  const digits = val.replace(/\D/g, '').slice(0, 4)
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`
  }
  return digits
}

const PAYMENT_METHOD_OPTIONS = [
  {
    value: 'CARD',
    label: 'Credit Card',
    description: 'Visa, Mastercard, etc.',
    icon: CreditCard,
    iconBg: 'bg-amber-50 text-amber-600',
  },
  {
    value: 'CASH',
    label: 'Cash',
    description: 'Pay on delivery',
    icon: Banknote,
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
  {
    value: 'VIREMENT',
    label: 'Virement',
    description: 'Bank transfer',
    icon: Building2,
    iconBg: 'bg-sky-50 text-sky-600',
  },
]

export default function Checkout() {
  const { reservationId } = useParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  const [reservation, setReservation] = useState(null)
  const [equipment, setEquipment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [paymentMethod, setPaymentMethod] = useState('CARD')
  const [savedCards, setSavedCards] = useState([])
  const [selectedSavedCardId, setSelectedSavedCardId] = useState(null)
  const [cardName, setCardName] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`agriloc-payment-settings-${currentUser?.id || 'guest'}`)
      if (raw) {
        const parsed = JSON.parse(raw)
        const cards = Array.isArray(parsed?.cards) ? parsed.cards : []
        setSavedCards(cards)
        const def = cards.find((c) => c.isDefault) || cards[0]
        if (def) {
          setSelectedSavedCardId(def.id)
          setCardName(def.holder || '')
          setCardExpiry(def.expiry || '')
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [currentUser?.id])

  const handleSelectSavedCard = (card) => {
    setSelectedSavedCardId(card.id)
    setCardName(card.holder || '')
    setCardExpiry(card.expiry || '')
    setCardNumber('')
    setCardCvc('')
    setSubmitError(null)
  }

  const handleUseNewCard = () => {
    setSelectedSavedCardId(null)
    setCardName('')
    setCardNumber('')
    setCardExpiry('')
    setCardCvc('')
    setSubmitError(null)
  }

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [copiedField, setCopiedField] = useState(null)

  const handleCopy = async (field, value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(field)
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev))
      }, 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  useEffect(() => {
    if (!reservationId) return
    let active = true
    setLoading(true)
    setError(null)

    reservationApi
      .getReservationDetails(reservationId)
      .then(async (res) => {
        if (!active) return
        const data = res.data
        const core = data?.reservation ?? data
        const embeddedEq = data?.equipment ?? core?.equipment ?? null
        const mergedReservation = {
          ...core,
          user: data?.user ?? core?.user,
          equipment: embeddedEq,
        }
        setReservation(mergedReservation)

        const eqId = core?.equipmentId ?? embeddedEq?.id
        if (eqId) {
          try {
            const eqRes = await equipmentApi.getEquipmentById(eqId)
            if (active && eqRes?.data) {
              setEquipment(eqRes.data)
              return
            }
          } catch {
            // fallback to embedded equipment if equipment-service fetch fails
          }
        }
        if (active && embeddedEq) {
          setEquipment(embeddedEq)
        }
      })
      .catch(() => {
        if (active) {
          setError(
            'Could not load reservation details. Make sure the backend is running (port 8080).'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reservationId])

  const eq = equipment || reservation?.equipment || {}

  // Derived price breakdown using real equipment pricePerDay from DB & reservation.notes
  const days = countDays(reservation?.startDate, reservation?.endDate)
  const pricePerDay = Number(
    eq?.pricePerDay ?? reservation?.pricePerDay ?? 0
  )
  const notesStr = String(reservation?.notes || '').toLowerCase()
  const hasOperator = Boolean(
    reservation?.withOperator || notesStr.includes('operator')
  )
  const hasDelivery = Boolean(
    reservation?.withDelivery || notesStr.includes('delivery')
  )
  const equipmentCost = Number((pricePerDay * days).toFixed(2))
  const operatorCost = Number(
    reservation?.operatorCost ?? (hasOperator ? 180 * days : 0)
  )
  const deliveryCost = Number(
    reservation?.deliveryCost ?? (hasDelivery ? 95 : 0)
  )
  const subtotal =
    reservation?.subtotal != null
      ? Number(reservation.subtotal)
      : Number((equipmentCost + operatorCost + deliveryCost).toFixed(2))

  const serviceFee = Math.round(subtotal * 0.05)
  const total = Number((subtotal + serviceFee).toFixed(2))
  const serviceFeePct = 5

  const dateLabel =
    reservation?.startDate && reservation?.endDate
      ? `${formatDateShort(reservation.startDate)} – ${formatDateShort(reservation.endDate)}`
      : '—'

  const equipmentName =
    eq?.name ||
    reservation?.equipmentName ||
    `Equipment #${reservation?.equipmentId ?? ''}`

  const equipmentCategory =
    eq?.category || reservation?.equipmentCategory || null
  const equipmentLocation = eq?.location || reservation?.location || null
  const isAvailable = eq?.available !== false

  const equipmentImageUrl =
    eq?.imageUrl ||
    reservation?.equipmentImageUrl ||
    getEquipmentImage(eq)

  const handleConfirm = async () => {
    if (!paymentMethod) {
      setSubmitError('Please select a payment method before confirming.')
      return
    }

    if (paymentMethod === 'CARD') {
      if (!selectedSavedCardId) {
        const digits = cardNumber.replace(/\s/g, '')
        if (!cardName.trim()) {
          setSubmitError('Please enter the cardholder name.')
          return
        }
        if (digits.length < 12) {
          setSubmitError('Please enter a valid card number.')
          return
        }
        if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
          setSubmitError('Please enter a valid expiry date (MM/YY).')
          return
        }
        if (cardCvc.replace(/\D/g, '').length < 3) {
          setSubmitError('Please enter a valid CVC.')
          return
        }
      }
    }

    setSubmitting(true)
    setSubmitError(null)

    try {
      await paymentApi.confirmReservation(reservationId, { paymentMethod })

      const eqId = reservation?.equipmentId || eq?.id
      if (eqId) {
        markEquipmentBooked(eqId)
        try {
          await equipmentApi.updateAvailability(eqId, false)
        } catch {
          // ignore if client role is not permitted to patch equipment directly
        }
      }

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
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="animate-pulse space-y-5">
            <div className="h-4 bg-gray-200 rounded w-36" />
            <div className="h-8 bg-gray-200 rounded-xl w-64" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-white rounded-2xl border border-gray-200 h-72" />
                <div className="bg-white rounded-2xl border border-gray-200 h-64" />
              </div>
              <div className="lg:col-span-5">
                <div className="bg-white rounded-2xl border border-gray-200 h-80" />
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
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-7">
        {/* Breadcrumb + Page header */}
        <div className="mb-6">
          <nav className="flex items-center gap-1.5 text-xs text-gray-500 mb-1.5">
            <Link to="/explore" className="hover:text-[#1B6B3A] transition-colors">
              Explore
            </Link>
            <span>&gt;</span>
            <span className="text-gray-800 font-medium">Checkout</span>
          </nav>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Confirm your booking
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ── LEFT: Equipment details + Payment method ── */}
          <div className="lg:col-span-7 space-y-5">
            {/* Equipment hero card */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
              <div className="relative h-56 sm:h-64 overflow-hidden bg-gray-100">
                {equipmentImageUrl ? (
                  <img
                    src={equipmentImageUrl}
                    alt={equipmentName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#EDF7F0] text-[#1B6B3A]">
                    <Tractor size={48} />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                {/* Top-left availability pill */}
                <div className="absolute top-3.5 left-3.5">
                  <span className="inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-xs text-[#1B6B3A] text-xs font-semibold px-3 py-1 rounded-full shadow-xs">
                    <CheckCircle2 size={13} />
                    {isAvailable ? 'Available' : 'Reserved'}
                  </span>
                </div>

                {/* Bottom-left equipment title & real info */}
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shrink-0">
                      <Tractor size={20} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display font-bold text-white text-lg sm:text-xl leading-tight truncate">
                        {equipmentName}
                      </h2>
                      {(equipmentLocation || equipmentCategory) && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-white/85 mt-0.5">
                          {equipmentLocation && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={12} />
                              {equipmentLocation}
                            </span>
                          )}
                          {equipmentLocation && equipmentCategory && <span>·</span>}
                          {equipmentCategory && <span>{equipmentCategory}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                  {pricePerDay > 0 && (
                    <div className="hidden sm:block text-right shrink-0">
                      <div className="text-white font-display font-extrabold text-lg">
                        {formatMoney(pricePerDay)}
                      </div>
                      <div className="text-[11px] text-white/80">per day</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Start / End / Duration boxes */}
              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-medium">
                    <Calendar size={12} className="text-gray-400" />
                    Start date
                  </div>
                  <div className="font-display font-bold text-sm text-gray-900 mt-1">
                    {formatDate(reservation?.startDate)}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-medium">
                    <Calendar size={12} className="text-gray-400" />
                    End date
                  </div>
                  <div className="font-display font-bold text-sm text-gray-900 mt-1">
                    {formatDate(reservation?.endDate)}
                  </div>
                </div>

                <div className="rounded-xl border border-[#1B6B3A]/15 bg-[#EDF7F0] px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#1B6B3A] font-medium">
                    <Clock size={12} />
                    Duration
                  </div>
                  <div className="font-display font-bold text-sm text-[#1B6B3A] mt-1">
                    {days} {days === 1 ? 'day' : 'days'}
                  </div>
                </div>
              </div>
            </div>

            {/* Payment method card */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-5 sm:p-6">
              <h3 className="font-display font-bold text-base text-gray-900">
                Payment method
              </h3>
              <p className="text-xs text-gray-500 mt-0.5 mb-4">
                Choose how you&apos;d like to pay.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PAYMENT_METHOD_OPTIONS.map((opt) => {
                  const selected = paymentMethod === opt.value
                  const IconComponent = opt.icon
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(opt.value)
                        setSubmitError(null)
                      }}
                      className={`flex flex-col items-center gap-2.5 rounded-xl border-2 p-4 text-center transition-all cursor-pointer ${
                        selected
                          ? 'border-[#1B6B3A] bg-[#EDF7F0]/60 shadow-xs'
                          : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/70'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${opt.iconBg}`}
                      >
                        <IconComponent size={20} />
                      </div>
                      <div>
                        <div
                          className={`text-xs font-bold ${
                            selected ? 'text-[#1B6B3A]' : 'text-gray-900'
                          }`}
                        >
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {opt.description}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Card details form when Credit Card is selected */}
              {paymentMethod === 'CARD' && (
                <div className="mt-5 pt-5 border-t border-gray-100 space-y-4">
                  {savedCards.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-gray-700">
                          Cartes enregistrées (Profil)
                        </span>
                        {selectedSavedCardId && (
                          <button
                            type="button"
                            onClick={handleUseNewCard}
                            className="text-xs font-semibold text-[#1B6B3A] hover:underline cursor-pointer"
                          >
                            + Utiliser une autre carte
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {savedCards.map((card) => {
                          const isSelected = selectedSavedCardId === card.id
                          return (
                            <button
                              key={card.id}
                              type="button"
                              onClick={() => handleSelectSavedCard(card)}
                              className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-[#1B6B3A] bg-[#EDF7F0]/70 ring-1 ring-[#1B6B3A]/30'
                                  : 'border-gray-200 bg-gray-50/50 hover:border-gray-300'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="px-2 py-1 rounded bg-white border border-gray-200 text-[10px] font-bold text-gray-700 shrink-0">
                                  {card.brand || 'Card'}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                                    <span>•••• {card.last4}</span>
                                    {card.isDefault && (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-[#1B6B3A] text-[10px] font-semibold">
                                        Default
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-gray-500 truncate">
                                    {card.holder} · Exp {card.expiry}
                                  </div>
                                </div>
                              </div>
                              {isSelected && (
                                <CheckCircle2 size={16} className="text-[#1B6B3A] shrink-0" />
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {selectedSavedCardId ? (
                    <div className="rounded-xl border border-emerald-200 bg-[#EDF7F0]/60 px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#1B6B3A]">
                      <div className="flex items-center gap-2">
                        <ShieldCheck size={16} className="shrink-0" />
                        <span>
                          Paiement prêt avec votre carte enregistrée <strong>{cardName}</strong> (Exp {cardExpiry}).
                        </span>
                      </div>
                    </div>
                  ) : (
                    <>
                  <div>
                    <label
                      htmlFor="card-name"
                      className="block text-xs font-semibold text-gray-700 mb-1.5"
                    >
                      Name on card
                    </label>
                    <input
                      id="card-name"
                      type="text"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="Henri Charpentier"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/50 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#1B6B3A] focus:ring-2 focus:ring-[#1B6B3A]/15 transition-all"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="card-number"
                      className="block text-xs font-semibold text-gray-700 mb-1.5"
                    >
                      Card number
                    </label>
                    <div className="relative">
                      <input
                        id="card-number"
                        type="text"
                        inputMode="numeric"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                        placeholder="1234 5678 9012 3456"
                        className="w-full pl-3.5 pr-20 py-2.5 rounded-xl border border-gray-200 bg-gray-50/50 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#1B6B3A] focus:ring-2 focus:ring-[#1B6B3A]/15 transition-all"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200">
                          VISA
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200">
                          MC
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="card-expiry"
                        className="block text-xs font-semibold text-gray-700 mb-1.5"
                      >
                        Expiry
                      </label>
                      <input
                        id="card-expiry"
                        type="text"
                        inputMode="numeric"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                        placeholder="MM/YY"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/50 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#1B6B3A] focus:ring-2 focus:ring-[#1B6B3A]/15 transition-all"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="card-cvc"
                        className="block text-xs font-semibold text-gray-700 mb-1.5"
                      >
                        CVC
                      </label>
                      <input
                        id="card-cvc"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="123"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/50 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#1B6B3A] focus:ring-2 focus:ring-[#1B6B3A]/15 transition-all"
                      />
                    </div>
                  </div>
                    </>
                  )}

                  <p className="flex items-center gap-1.5 text-[11px] text-gray-400 pt-1">
                    <Lock size={12} />
                    Your card is only authorized, and charged after the owner confirms.
                  </p>
                </div>
              )}

              {paymentMethod === 'CASH' && (
                <div className="mt-5 pt-4 border-t border-gray-100 text-xs text-gray-600 flex items-center gap-2">
                  <Banknote size={15} className="text-emerald-600 shrink-0" />
                  <span>Pay directly in cash when picking up or receiving the equipment.</span>
                </div>
              )}

              {paymentMethod === 'VIREMENT' && (
                <div className="mt-5 pt-5 border-t border-gray-100 space-y-3">
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <Building2 size={15} className="text-sky-600 shrink-0" />
                    <span>Effectuez le virement vers le compte AgriLoc ci-dessous :</span>
                  </div>

                  <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4 space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="text-[11px] text-gray-500">Titulaire du compte</div>
                        <div className="font-bold text-gray-900 mt-0.5">AgriLoc SARL</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-gray-500">Banque · BIC / SWIFT</div>
                        <div className="font-semibold text-gray-900 mt-0.5">
                          Attijariwafa Bank · <span className="font-mono">BCMAMAMC</span>
                        </div>
                      </div>
                    </div>

                    {[
                      {
                        key: 'rib',
                        label: 'RIB (Relevé d’Identité Bancaire)',
                        value: '007 810 0013138000301755 27',
                      },
                      {
                        key: 'iban',
                        label: 'IBAN',
                        value: 'MA64 007 810 0013138000301755 27',
                      },
                      {
                        key: 'ref',
                        label: 'Référence à indiquer',
                        value: `AGR-RES-${reservationId}`,
                      },
                    ].map((item) => {
                      const isCopied = copiedField === item.key
                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-2 bg-white border border-gray-200/80 rounded-lg px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] text-gray-400 font-medium">
                              {item.label}
                            </div>
                            <div className="font-mono font-bold text-gray-900 text-xs truncate">
                              {item.value}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.key, item.value)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors shrink-0 cursor-pointer ${
                              isCopied
                                ? 'bg-[#EDF7F0] text-[#1B6B3A] border-[#1B6B3A]/30'
                                : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                            }`}
                          >
                            {isCopied ? <Check size={12} /> : <Copy size={12} />}
                            {isCopied ? 'Copié' : 'Copier'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {submitError && (
                <div className="flex items-start gap-2 bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 mt-4 text-xs">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT: Price summary + CTA ── */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-5 sm:p-6">
              <h3 className="font-display font-bold text-base text-gray-900 mb-4">
                Price summary
              </h3>

              <div className="space-y-2.5 text-xs">
                {pricePerDay > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Daily rate</span>
                    <span className="font-semibold text-gray-900">
                      {formatMoney(pricePerDay)} / day
                    </span>
                  </div>
                )}
                {days > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Duration</span>
                    <span className="font-semibold text-gray-900">
                      × {days} {days === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                )}
                {equipmentCost > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Rental subtotal</span>
                    <span className="font-semibold text-gray-900">
                      {formatMoney(equipmentCost)}
                    </span>
                  </div>
                )}
                {operatorCost > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Operator · {days} {days === 1 ? 'day' : 'days'}</span>
                    <span className="font-semibold text-gray-900">
                      {formatMoney(operatorCost)}
                    </span>
                  </div>
                )}
                {deliveryCost > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Farm delivery</span>
                    <span className="font-semibold text-gray-900">
                      {formatMoney(deliveryCost)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Service fee ({serviceFeePct}%)</span>
                  <span className="font-semibold text-gray-900">
                    {formatMoney(serviceFee)}
                  </span>
                </div>

                <div className="flex items-baseline justify-between pt-3.5 border-t border-gray-100 mt-3">
                  <div>
                    <div className="font-display font-bold text-base text-gray-900">Total</div>
                    <div className="text-[11px] text-gray-400">VAT included</div>
                  </div>
                  <div className="font-display font-extrabold text-2xl text-[#1B6B3A]">
                    {formatMoney(total)}
                  </div>
                </div>
              </div>

              {/* CTA button */}
              <button
                type="button"
                onClick={handleConfirm}
                disabled={submitting}
                className="w-full mt-5 bg-[#1B6B3A] hover:bg-[#15572F] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold text-sm py-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Confirming…
                  </>
                ) : (
                  <>
                    Reserve {dateLabel}
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400 text-center mt-3">
                <Lock size={11} />
                You won&apos;t be charged until the owner confirms.
              </p>
            </div>

            {/* Insurance */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#EDF7F0] text-[#1B6B3A] flex items-center justify-center shrink-0">
                <ShieldCheck size={16} />
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Breakdown &amp; damage insurance included on every booking.
              </p>
            </div>

            {/* Free cancellation */}
            <div className="bg-[#FDF8EC] border border-[#F3E3BD] rounded-2xl p-4 flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#F5E6C4] text-[#9A6B16] flex items-center justify-center shrink-0">
                <RotateCcw size={14} />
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
