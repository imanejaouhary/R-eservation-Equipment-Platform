import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { equipmentApi } from '../api/equipmentApi'
import Layout from '../components/Layout'
import ReservationSidebar from '../components/ReservationSidebar'
import {
  CATEGORY_LABELS,
  getEquipmentImage,
} from '../data/equipmentAssets'
import {
  ChevronLeft,
  MapPin,
  Star,
  Zap,
  ShieldCheck,
  Calendar,
  Tractor,
  AlertCircle,
} from 'lucide-react'
import { addDays } from 'date-fns'

export default function EquipmentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [equipment, setEquipment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [startDate, setStartDate] = useState(() => addDays(new Date(), 1))
  const [endDate, setEndDate] = useState(() => addDays(new Date(), 4))

  const loadEquipment = useCallback(() => {
    let active = true
    setLoading(true)
    setError(null)
    equipmentApi
      .getEquipmentById(id)
      .then((res) => {
        if (!active) return
        if (!res?.data?.id) {
          setEquipment(null)
          setError({
            type: 'not_found',
            message: 'This equipment could not be found.',
          })
          return
        }
        setEquipment(res.data)
      })
      .catch((err) => {
        if (!active) return
        setEquipment(null)
        const status = err?.response?.status
        if (status === 404) {
          setError({
            type: 'not_found',
            message: `Equipment #${id} does not exist or has been removed.`,
          })
        } else {
          setError({
            type: 'unavailable',
            message:
              err?.response?.data?.message ||
              'Equipment service is temporarily unavailable. Please try again.',
          })
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    const cleanup = loadEquipment()
    return cleanup
  }, [loadEquipment])

  if (loading) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="h-96 bg-white dark:bg-[#111713] rounded-2xl border border-gray-200 dark:border-white/10 animate-pulse" />
        </div>
      </Layout>
    )
  }

  if (error || !equipment) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white dark:bg-[#111713] rounded-2xl border border-red-200 dark:border-red-900/50 p-8 text-center space-y-3">
            <AlertCircle size={32} className="text-red-500 mx-auto" />
            <h1 className="font-display text-xl font-bold text-gray-900 dark:text-white">
              {error?.type === 'not_found'
                ? 'Equipment not found'
                : 'Service temporarily unavailable'}
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-300 max-w-md mx-auto">
              {error?.message || 'Unable to load equipment details.'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} />
                Back to explore
              </button>
              <button
                type="button"
                onClick={loadEquipment}
                className="px-4 py-2 rounded-lg bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-5">
        <button
          type="button"
          onClick={() => navigate('/explore')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-[#1B6B3A] dark:hover:text-emerald-400 mb-3.5 transition-colors cursor-pointer"
        >
          <ChevronLeft size={16} />
          Back to explore
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:items-stretch">
          {/* Left: Details */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="relative rounded-lg overflow-hidden bg-gray-100 dark:bg-white/5 h-52 sm:h-60 lg:h-auto lg:flex-1 lg:min-h-[220px] border border-gray-200 dark:border-white/10">
              <img
                src={getEquipmentImage(equipment)}
                alt={equipment?.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="bg-white/95 dark:bg-[#111A15]/90 text-gray-800 dark:text-gray-200 text-[11px] font-semibold px-2.5 py-1 rounded-md">
                  {CATEGORY_LABELS[equipment?.category] || equipment?.category}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-md ${
                    equipment?.isAvailable
                      ? 'bg-[#16532D] text-white'
                      : 'bg-red-600 text-white'
                  }`}
                >
                  {equipment?.isAvailable ? 'Available' : 'Unavailable'}
                </span>
              </div>
            </div>

            <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3.5 border-b border-gray-100 dark:border-white/10">
                <div>
                  <h1 className="font-display text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white">
                    {equipment?.name}
                  </h1>
                  <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} className="text-gray-400" />
                      {equipment?.location || 'Chartres · Eure-et-Loir'}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-gray-800 dark:text-gray-200 font-semibold">
                      <Star size={13} className="text-amber-400 fill-amber-400" />
                      {equipment?.rating ?? '4.9'} ({equipment?.rentalsCount ?? 65} rentals)
                    </span>
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="font-display text-2xl font-extrabold text-[#1B6B3A] dark:text-emerald-400">
                    {equipment?.pricePerDay?.toLocaleString()} DH
                  </div>
                  <div className="text-[11px] text-gray-400">per day</div>
                </div>
              </div>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 py-3.5 border-b border-gray-100 dark:border-white/10">
                <div className="bg-[#F6F7F2] dark:bg-white/[0.04] rounded-lg p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 mb-0.5">
                    <Zap size={12} className="text-[#1B6B3A] dark:text-emerald-400" />
                    Power
                  </div>
                  <div className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white">
                    {equipment?.horsePower ? `${equipment.horsePower} HP` : '155 HP'}
                  </div>
                </div>
                <div className="bg-[#F6F7F2] dark:bg-white/[0.04] rounded-lg p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 mb-0.5">
                    <Calendar size={12} className="text-[#1B6B3A] dark:text-emerald-400" />
                    Year
                  </div>
                  <div className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white">
                    {equipment?.year || '2022'}
                  </div>
                </div>
                <div className="bg-[#F6F7F2] dark:bg-white/[0.04] rounded-lg p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 mb-0.5">
                    <Tractor size={12} className="text-[#1B6B3A] dark:text-emerald-400" />
                    Status
                  </div>
                  <div className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white">
                    {equipment?.status || 'OPERATIONAL'}
                  </div>
                </div>
                <div className="bg-[#F6F7F2] dark:bg-white/[0.04] rounded-lg p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 mb-0.5">
                    <ShieldCheck size={12} className="text-[#1B6B3A] dark:text-emerald-400" />
                    Insurance
                  </div>
                  <div className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white">Included</div>
                </div>
              </div>

              <div className="pt-3.5">
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Machine overview
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed line-clamp-3">
                  {equipment?.description ||
                    'Well-maintained agricultural machine ready for field operations. Full maintenance log verified, GPS guidance compatible, and available with certified operator or farm delivery.'}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Interactive Reservation Sidebar */}
          <div className="lg:col-span-5">
            <ReservationSidebar
              compact
              equipment={equipment}
              startDate={startDate}
              endDate={endDate}
              onDatesChange={(s, e) => {
                setStartDate(s)
                setEndDate(e)
              }}
            />
          </div>
        </div>
      </div>
    </Layout>
  )
}
