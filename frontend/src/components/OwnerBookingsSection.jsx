import { useState, useEffect } from 'react'
import { reservationApi } from '../api/reservationApi'
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  Tractor,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'

function formatDate(str) {
  if (!str) return '—'
  try {
    return format(parseISO(str), 'MMM d, yyyy')
  } catch {
    return str
  }
}

export default function OwnerBookingsSection({ ownerId }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)

  const loadBookings = () => {
    if (!ownerId) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    reservationApi
      .getReservationsByOwner(ownerId)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : []
        setBookings(list)
      })
      .catch(() =>
        setError('Could not load incoming bookings for your equipment.')
      )
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadBookings()
  }, [ownerId])

  const handleAction = async (id, action) => {
    setUpdatingId(id)
    setError(null)
    try {
      const res =
        action === 'complete'
          ? await reservationApi.completeReservation(id)
          : await reservationApi.cancelReservation(id)
      const updated = res.data
      setBookings((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                status:
                  updated?.status ||
                  (action === 'complete' ? 'COMPLETED' : 'CANCELLED'),
              }
            : b
        )
      )
    } catch (err) {
      setError(err.response?.data?.message || `Action failed for booking #${id}.`)
    } finally {
      setUpdatingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="animate-spin text-[#1B6B3A]" size={28} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-5 flex items-center gap-3 text-red-700 text-xs">
        <AlertCircle size={18} className="shrink-0" />
        <span>{error}</span>
      </div>
    )
  }

  if (bookings.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200/90 p-12 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#EDF7F0] text-[#1B6B3A] flex items-center justify-center mx-auto mb-3">
          <Calendar size={22} />
        </div>
        <h3 className="font-display font-bold text-gray-900 text-base">
          No incoming bookings yet
        </h3>
        <p className="text-xs text-gray-500 mt-1">
          When farmers book your machines, their reservations will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {bookings.map((b) => (
        <div
          key={b.id}
          className="bg-white rounded-2xl border border-gray-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-display font-bold text-sm text-gray-900">
                Booking #{b.id}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700">
                <Tractor size={11} />
                Machine #{b.equipmentId}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EDF7F0] text-[#1B6B3A]">
                {b.status}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <Clock size={12} />
                {formatDate(b.startDate)} → {formatDate(b.endDate)}
              </span>
              <span className="font-semibold text-[#1B6B3A]">
                {b.totalPrice != null ? `${b.totalPrice} DH` : '—'}
              </span>
              {b.notes && <span className="text-gray-400">· {b.notes}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
              <>
                <button
                  type="button"
                  disabled={updatingId === b.id}
                  onClick={() => handleAction(b.id, 'complete')}
                  className="inline-flex items-center gap-1 bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 size={13} />
                  Mark completed
                </button>
                <button
                  type="button"
                  disabled={updatingId === b.id}
                  onClick={() => handleAction(b.id, 'cancel')}
                  className="inline-flex items-center gap-1 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  <XCircle size={13} />
                  Reject
                </button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
