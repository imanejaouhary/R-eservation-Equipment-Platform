import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  UserCheck,
  Truck,
  MapPin,
  Star,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  isSameDay,
  isWithinInterval,
  isBefore,
  differenceInCalendarDays,
  startOfDay,
  parseISO,
} from 'date-fns'
import { reservationApi } from '../api/reservationApi'
import { getBookedDateRanges } from '../utils/equipmentApprovals'
import { CATEGORY_LABELS, getEquipmentImage } from '../data/equipmentAssets'
import { useAuth } from '../context/AuthContext'

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
        checked ? 'bg-[#1B6B3A]' : 'bg-gray-200'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

export default function ReservationSidebar({
  equipment,
  startDate,
  endDate,
  onDatesChange,
  compact = false,
}) {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const [currentMonth, setCurrentMonth] = useState(
    () => startDate || new Date()
  )
  const [withOperator, setWithOperator] = useState(true)
  const [withDelivery, setWithDelivery] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)
  const [ownerBookedRanges, setOwnerBookedRanges] = useState([])

  useEffect(() => {
    if (!equipment?.id) {
      setOwnerBookedRanges([])
      return
    }
    let cancelled = false
    if (equipment.ownerId) {
      reservationApi
        .getReservationsByOwner(equipment.ownerId)
        .then((res) => {
          if (cancelled) return
          const list = Array.isArray(res?.data) ? res.data : []
          const matched = list
            .filter(
              (b) =>
                Number(b.equipmentId) === Number(equipment.id) &&
                (b.status === 'CONFIRMED' || b.status === 'COMPLETED') &&
                b.startDate &&
                b.endDate
            )
            .map((b) => ({
              startDate: String(b.startDate).slice(0, 10),
              endDate: String(b.endDate).slice(0, 10),
            }))
          setOwnerBookedRanges(matched)
        })
        .catch(() => {
          if (!cancelled) setOwnerBookedRanges([])
        })
    }
    return () => {
      cancelled = true
    }
  }, [equipment?.id, equipment?.ownerId])

  const bookedRanges = useMemo(() => {
    const localRanges = getBookedDateRanges(equipment?.id)
    const merged = [...localRanges, ...ownerBookedRanges]
    return merged.map((r) => ({
      start: startOfDay(parseISO(r.startDate)),
      end: startOfDay(parseISO(r.endDate)),
    }))
  }, [equipment?.id, ownerBookedRanges])

  const isDayBooked = (day) => {
    const d = startOfDay(day)
    return bookedRanges.some(
      (r) => !Number.isNaN(r.start.getTime()) && !Number.isNaN(r.end.getTime()) && isWithinInterval(d, r)
    )
  }

  const rangeOverlapsBooked = (from, to) => {
    if (!from || !to) return false
    const start = isBefore(from, to) ? from : to
    const end = isBefore(from, to) ? to : from
    return eachDayOfInterval({ start: startOfDay(start), end: startOfDay(end) }).some(isDayBooked)
  }

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })
  // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
  const leadingEmpty = (getDay(monthStart) + 6) % 7
  const today = startOfDay(new Date())

  const handleDayClick = (day) => {
    if (isBefore(day, today) || isDayBooked(day)) return
    setSuccessMsg(null)
    setErrorMsg(null)

    if (!startDate || (startDate && endDate)) {
      onDatesChange(day, null)
    } else if (isBefore(day, startDate)) {
      if (rangeOverlapsBooked(day, startDate)) {
        setErrorMsg('Some dates in that range are already reserved. Please pick free dates.')
        onDatesChange(day, null)
      } else {
        onDatesChange(day, startDate)
      }
    } else if (isSameDay(day, startDate)) {
      onDatesChange(day, day)
    } else {
      if (rangeOverlapsBooked(startDate, day)) {
        setErrorMsg('Some dates in that range are already reserved. Please pick free dates.')
        onDatesChange(day, null)
      } else {
        onDatesChange(startDate, day)
      }
    }
  }

  const days =
    startDate && endDate
      ? Math.max(1, differenceInCalendarDays(endDate, startDate) + 1)
      : startDate
      ? 1
      : 0

  const pricePerDay = Number(equipment?.pricePerDay ?? 0)
  const equipmentCost = Number((pricePerDay * days).toFixed(2))
  const operatorCost = withOperator ? Number((180 * days).toFixed(2)) : 0
  const deliveryCost = withDelivery ? 95 : 0
  const subtotal = Number((equipmentCost + operatorCost + deliveryCost).toFixed(2))
  const serviceFee = Number((subtotal * 0.05).toFixed(2))
  const total = Number((subtotal + serviceFee).toFixed(2))
  const formatDH = (val) =>
    Number(val || 0).toLocaleString('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

  const handleReserve = async () => {
    if (!equipment) return
    if (!currentUser?.id) {
      navigate('/login')
      return
    }
    if (!startDate) {
      setErrorMsg('Select your rental dates on the calendar.')
      return
    }
    const effectiveEnd = endDate || startDate

    setSubmitting(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const payload = {
        userId: currentUser.id,
        equipmentId: equipment.id,
        startDate: `${format(startDate, 'yyyy-MM-dd')}T08:00:00`,
        endDate: `${format(effectiveEnd, 'yyyy-MM-dd')}T18:00:00`,
        withOperator: Boolean(withOperator),
        withDelivery: Boolean(withDelivery),
        notes: [
          withOperator ? 'With certified operator' : null,
          withDelivery ? 'Delivery to farm' : null,
        ]
          .filter(Boolean)
          .join(' · ') || 'Standard rental',
      }
      const createRes = await reservationApi.createReservation(payload)
      const reservationId = createRes.data?.id

      if (reservationId) {
        // Navigate to checkout for payment method selection
        navigate(`/checkout/${reservationId}`)
      } else {
        setSuccessMsg('Reservation created! Check My bookings for details.')
      }
    } catch (err) {
      const apiMsg =
        err.response?.data?.message ||
        (typeof err.response?.data === 'string' ? err.response.data : null) ||
        err.response?.data?.error
      setErrorMsg(
        apiMsg ||
          'Backend unavailable or booking failed. Start Docker services on port 8080 to confirm live.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!equipment) return null

  const dateRangeLabel =
    startDate && endDate
      ? `${format(startDate, 'd')} – ${format(endDate, 'd MMM')}`
      : startDate
      ? format(startDate, 'd MMM')
      : 'Select dates'

  return (
    <aside className={compact ? 'h-full flex flex-col' : 'space-y-3 lg:sticky lg:top-20'}>
      <div className={`bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 shadow-sm ${compact ? 'p-4 h-full flex flex-col justify-between' : 'p-5'}`}>
        {/* Selected Equipment Header */}
        {!compact && (
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
            <img
              src={getEquipmentImage(equipment)}
              alt={equipment.name}
              className="w-14 h-12 rounded-xl object-cover bg-gray-100 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Your reservation
              </div>
              <button
                type="button"
                onClick={() => navigate(`/equipments/${equipment.id}`)}
                className="font-display font-bold text-gray-900 text-sm truncate block hover:text-[#1B6B3A] transition-colors cursor-pointer text-left w-full"
              >
                {equipment.name}
              </button>
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-0.5 truncate">
                <span>{CATEGORY_LABELS[equipment.category] || equipment.category}</span>
                {equipment.horsePower && (
                  <>
                    <span>·</span>
                    <span>{equipment.horsePower} HP</span>
                  </>
                )}
                <span>·</span>
                <span className="inline-flex items-center gap-0.5 text-gray-700 font-medium">
                  <Star size={11} className="text-amber-400 fill-amber-400" />
                  {equipment.rating ?? '4.9'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Month Calendar */}
        <div className={`${compact ? 'pb-2.5' : 'py-4'} border-b border-gray-100 dark:border-white/10`}>
          <div className={`flex items-center justify-between ${compact ? 'mb-1.5' : 'mb-3'}`}>
            <button
              type="button"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm font-semibold text-gray-900">
              {format(currentMonth, 'MMMM yyyy')}
            </span>
            <button
              type="button"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {WEEKDAYS.map((d) => (
              <div key={d} className="text-[11px] font-medium text-gray-400 py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1 text-center">
            {Array.from({ length: leadingEmpty }).map((_, idx) => (
              <div key={`empty-${idx}`} />
            ))}
            {daysInMonth.map((day) => {
              const isPast = isBefore(day, today)
              const isBooked = isDayBooked(day)
              const isDisabled = isPast || isBooked
              const isStart = !isDisabled && startDate && isSameDay(day, startDate)
              const isEnd = !isDisabled && endDate && isSameDay(day, endDate)
              const inRange =
                !isDisabled &&
                startDate &&
                endDate &&
                isWithinInterval(day, { start: startDate, end: endDate }) &&
                !isStart &&
                !isEnd

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  disabled={isDisabled}
                  title={isBooked ? 'Already reserved on this date' : undefined}
                  onClick={() => handleDayClick(day)}
                  className={`${compact ? 'h-7' : 'h-8'} w-full text-xs font-medium transition-all flex items-center justify-center ${
                    isBooked
                      ? 'bg-gray-200 dark:bg-white/10 text-gray-400 dark:text-gray-500 line-through rounded-lg cursor-not-allowed'
                      : isPast
                      ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                      : isStart || isEnd
                      ? 'bg-[#1B6B3A] text-white font-bold rounded-lg shadow-2xs cursor-pointer'
                      : inRange
                      ? 'bg-[#E6F4EA] dark:bg-emerald-950/70 text-[#1B6B3A] dark:text-emerald-300 font-semibold cursor-pointer'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg cursor-pointer'
                  }`}
                >
                  {format(day, 'd')}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-4 mt-3 text-[11px] text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-[#1B6B3A]" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-gray-200" />
              Unavailable
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs border border-gray-300 bg-white" />
              Available
            </span>
          </div>
        </div>

        {/* Options Toggles */}
        <div className={`${compact ? 'py-2.5 space-y-2' : 'py-4 space-y-3'} border-b border-gray-100 dark:border-white/10`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#EDF7F0] text-[#1B6B3A] flex items-center justify-center shrink-0">
                <UserCheck size={15} />
              </div>
              <div>
                <div className="text-xs font-semibold text-gray-900">
                  With certified operator
                </div>
                <div className="text-[11px] text-gray-500">+180 DH / day</div>
              </div>
            </div>
            <Toggle checked={withOperator} onChange={setWithOperator} />
          </div>

          {/* Handover choice: Self-pickup vs Farm delivery */}
          <div className="pt-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
              Handover method
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWithDelivery(false)}
                className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                  !withDelivery
                    ? 'border-[#1B6B3A] dark:border-emerald-500 bg-[#EDF7F0] dark:bg-emerald-950/60'
                    : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <MapPin
                    size={14}
                    className={!withDelivery ? 'text-[#1B6B3A] dark:text-emerald-400' : 'text-gray-400'}
                  />
                  <span
                    className={`text-[10px] font-bold ${
                      !withDelivery ? 'text-[#1B6B3A] dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    Free
                  </span>
                </div>
                <div className="text-xs font-semibold text-gray-900 dark:text-white leading-tight">
                  Self-pickup
                </div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                  Pick up at agency
                </div>
              </button>

              <button
                type="button"
                onClick={() => setWithDelivery(true)}
                className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                  withDelivery
                    ? 'border-[#1B6B3A] dark:border-emerald-500 bg-[#EDF7F0] dark:bg-emerald-950/60'
                    : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <Truck
                    size={14}
                    className={withDelivery ? 'text-[#1B6B3A] dark:text-emerald-400' : 'text-gray-400'}
                  />
                  <span
                    className={`text-[10px] font-bold ${
                      withDelivery ? 'text-[#1B6B3A] dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    +95 DH
                  </span>
                </div>
                <div className="text-xs font-semibold text-gray-900 dark:text-white leading-tight">
                  Farm delivery
                </div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                  Round trip to farm
                </div>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-[#EDF7F0] text-[#1B6B3A] text-[11px] font-medium px-3 py-2 rounded-xl">
            <ShieldCheck size={14} className="shrink-0" />
            <span>Breakdown &amp; damage insurance included on every booking</span>
          </div>
        </div>

        {/* Price Breakdown */}
        <div className={`${compact ? 'py-2.5 space-y-1' : 'py-4 space-y-2'} text-xs`}>
          <div className="flex justify-between text-gray-600">
            <span>
              {formatDH(pricePerDay)} DH × {days} {days === 1 ? 'day' : 'days'}
            </span>
            <span className="font-medium text-gray-900">{formatDH(equipmentCost)} DH</span>
          </div>
          {withOperator && days > 0 && (
            <div className="flex justify-between text-gray-600">
              <span>
                Operator · {days} {days === 1 ? 'day' : 'days'}
              </span>
              <span className="font-medium text-gray-900">{formatDH(operatorCost)} DH</span>
            </div>
          )}
          {withDelivery && days > 0 && (
            <div className="flex justify-between text-gray-600">
              <span>Farm delivery</span>
              <span className="font-medium text-gray-900">{formatDH(deliveryCost)} DH</span>
            </div>
          )}
          <div className="flex justify-between text-gray-600">
            <span>Service fee (5%)</span>
            <span className="font-medium text-gray-900">{formatDH(serviceFee)} DH</span>
          </div>
          <div className="flex items-baseline justify-between pt-2.5 border-t border-gray-100">
            <div>
              <div className="font-display font-bold text-sm text-gray-900">Total</div>
              <div className="text-[10px] text-gray-400">VAT included</div>
            </div>
            <div className="font-display font-extrabold text-xl text-gray-900">
              {formatDH(total)} DH
            </div>
          </div>
        </div>

        {/* Alerts */}
        {successMsg && (
          <div className="flex items-start gap-2 bg-[#EDF7F0] text-[#1B6B3A] border border-emerald-200 rounded-xl p-3 mb-3 text-xs font-medium">
            <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-start gap-2 bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 mb-3 text-xs">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Reserve CTA */}
        <button
          type="button"
          onClick={handleReserve}
          disabled={
            submitting ||
            !startDate ||
            rangeOverlapsBooked(startDate, endDate || startDate)
          }
          className={`w-full bg-[#1B6B3A] hover:bg-[#15572F] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold text-sm ${compact ? 'py-2.5' : 'py-3'} rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs`}
        >
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Confirming…
            </>
          ) : (
            <>Reserve {dateRangeLabel} →</>
          )}
        </button>

        <p className="text-[11px] text-gray-400 text-center mt-2">
          {compact
            ? 'Free cancellation up to 48h · Charged only after confirmation.'
            : "You won't be charged until the owner confirms."}
        </p>
      </div>

      {/* Free cancellation note */}
      {!compact && (
        <div className="bg-[#FDF8EC] border border-[#F3E3BD] rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-gray-700">
          <div className="w-6 h-6 rounded-full bg-[#F5E6C4] text-[#9A6B16] flex items-center justify-center shrink-0 mt-0.5">
            <RotateCcw size={12} />
          </div>
          <p className="leading-relaxed">
            <span className="font-semibold text-gray-900">Free cancellation</span> up to 48 h before
            pickup. Weather-related delays? Reschedule at no cost.
          </p>
        </div>
      )}
    </aside>
  )
}
