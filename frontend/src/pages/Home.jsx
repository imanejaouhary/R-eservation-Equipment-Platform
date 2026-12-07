import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { equipmentApi } from '../api/equipmentApi'
import { getPublicAgencies } from '../api/userApi'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { isEquipmentApproved, isEquipmentBooked } from '../utils/equipmentApprovals'
import Layout from '../components/Layout'
import HeroSection from '../components/HeroSection'
import CustomSelect from '../components/CustomSelect'
import EquipmentMap, { resolveEquipmentCoords } from '../components/EquipmentMap'
import {
  CATEGORY_LABELS,
  getEquipmentImage,
} from '../data/equipmentAssets'
import {
  Heart,
  MapPin,
  Map as MapIcon,
  Star,
  Zap,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  Plus,
  Edit3,
  Trash2,
  ToggleLeft,
  ToggleRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { addDays, format, parseISO } from 'date-fns'

const CATEGORIES = [
  { id: 'ALL', label: 'All', count: 248 },
  { id: 'TRACTOR', label: 'Tractors', count: 82 },
  { id: 'HARVESTER', label: 'Combine harvesters', count: 27 },
  { id: 'SEEDER', label: 'Seed drills', count: 34 },
  { id: 'SPRAYER', label: 'Sprayers', count: 31 },
  { id: 'BALER', label: 'Balers', count: 22 },
  { id: 'PLOW', label: 'Ploughs', count: 25 },
  { id: 'TRAILER', label: 'Trailers', count: 17 },
]

function enrichEquipment(eq, _idx, agencyMap = {}) {
  const booked = isEquipmentBooked(eq.id)
  const agency = eq.ownerId ? agencyMap[String(eq.ownerId)] : null
  return {
    ...eq,
    ownerName:
      agency?.companyName ||
      agency?.ownerName ||
      eq.ownerName ||
      (eq.ownerId ? `Agency #${eq.ownerId}` : 'Agricultural Agency'),
    ownerLogo: agency?.logoUrl || eq.ownerLogo || null,
    isAvailable: booked ? false : eq.isAvailable,
    imageUrl: eq.imageUrl || getEquipmentImage(eq),
    specs:
      eq.specs ||
      [
        eq.horsePower ? `${eq.horsePower} HP` : null,
        eq.status === 'OPERATIONAL' ? 'Verified' : eq.status,
        eq.year ? String(eq.year) : null,
      ].filter(Boolean),
    availabilityNote: eq.isAvailable
      ? 'Available your dates'
      : 'Limited availability',
  }
}

function MachineCard({
  eq,
  favorite,
  onToggleFavorite,
  onOpenDetail,
  listView,
  canManage,
  onEdit,
  onDelete,
  onToggleAvailability,
  togglingId,
}) {
  const isLocked = eq.isAvailable === false
  return (
    <article
      onClick={!isLocked ? onOpenDetail : undefined}
      role={!isLocked ? 'button' : undefined}
      tabIndex={!isLocked ? 0 : undefined}
      onKeyDown={
        !isLocked
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onOpenDetail()
              }
            }
          : undefined
      }
      aria-disabled={isLocked}
      className={`bg-white dark:bg-[#111A15] rounded-lg border transition-all overflow-hidden group ${
        isLocked
          ? 'border-gray-200 dark:border-white/10 opacity-75 cursor-not-allowed'
          : 'border-gray-200 dark:border-white/10 hover:border-[#1B6B3A]/60 dark:hover:border-emerald-500/50 cursor-pointer'
      } ${listView ? 'flex flex-col sm:flex-row' : 'flex flex-col'}`}
    >
      {/* Photo */}
      <div
        className={`relative bg-gray-100 dark:bg-white/5 overflow-hidden ${
          listView ? 'sm:w-64 h-44 sm:h-auto shrink-0' : 'h-44 w-full'
        }`}
      >
        <img
          src={getEquipmentImage(eq)}
          alt={eq.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
        />

        {/* Heart favorite button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onToggleFavorite(eq)
          }}
          aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
          title={favorite ? 'Saved in favorites' : 'Save to favorites'}
          className="absolute top-3 right-3 w-8 h-8 rounded-md bg-white/95 dark:bg-[#111A15]/90 flex items-center justify-center shadow-xs hover:scale-105 transition-transform cursor-pointer"
        >
          <Heart
            size={15}
            className={
              favorite ? 'text-rose-500 fill-rose-500' : 'text-gray-500 dark:text-gray-300'
            }
          />
        </button>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-gray-400">
                <span>{CATEGORY_LABELS[eq.category] || eq.category}</span>
                <span>·</span>
                <span className={!isLocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                  {!isLocked ? 'Available' : 'Reserved'}
                </span>
              </div>
              <h3 className="font-display font-bold text-gray-900 dark:text-white text-base leading-snug mt-0.5 group-hover:text-[#1B6B3A] dark:group-hover:text-emerald-400 transition-colors truncate">
                {eq.name}
              </h3>
            </div>
            <div className="text-right shrink-0">
              <div className="font-display font-bold text-gray-900 dark:text-white text-base leading-none">
                {eq.pricePerDay?.toLocaleString()} DH
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">/ day</div>
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-1.5">
            <MapPin size={12} className="text-gray-400 shrink-0" />
            <span className="truncate">{eq.location || 'Nearby farm'}</span>
          </div>

          {/* Clean inline specs */}
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2.5 truncate">
            {(eq.specs || []).slice(0, 3).join(' · ')}
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 pt-3.5 mt-3.5 border-t border-gray-100 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            {eq.ownerLogo ? (
              <img
                src={eq.ownerLogo}
                alt={eq.ownerName || 'Agency'}
                className="w-7 h-7 rounded-full object-cover border border-gray-200 dark:border-white/15 shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#EDF7F0] text-[#1B6B3A] font-bold text-[11px] flex items-center justify-center shrink-0">
                {(eq.ownerName || 'A').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">
                {eq.ownerName || `Agency #${eq.ownerId || 1}`}
              </div>
              <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                <Star size={10} className="text-amber-400 fill-amber-400" />
                <span className="font-medium text-gray-700 dark:text-gray-300">{eq.rating ?? '4.8'}</span>
                <span>· {eq.rentalsCount ?? 24} rentals</span>
              </div>
            </div>
          </div>

          {isLocked ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 dark:text-red-400 shrink-0">
              Reserved
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 dark:text-gray-400 group-hover:text-[#1B6B3A] dark:group-hover:text-emerald-400 transition-colors shrink-0">
              View details
              <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          )}
        </div>

        {canManage && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center flex-wrap gap-1.5 pt-3 mt-3 border-t border-gray-100 dark:border-white/10"
          >
            <button
              type="button"
              onClick={() => onEdit(eq)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200 transition-colors cursor-pointer"
            >
              <Edit3 size={12} />
              Modifier
            </button>
            <button
              type="button"
              disabled={togglingId === eq.id}
              onClick={() => onToggleAvailability(eq)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                eq.isAvailable
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
              }`}
            >
              {eq.isAvailable ? <ToggleRight size={13} /> : <ToggleLeft size={13} />}
              {eq.isAvailable ? 'Disponible' : 'Indisponible'}
            </button>
            <button
              type="button"
              onClick={() => onDelete(eq)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition-colors cursor-pointer ml-auto"
            >
              <Trash2 size={12} />
              Supprimer
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const [equipments, setEquipments] = useState([])
  const [fetchError, setFetchError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('ALL')
  const [sortBy, setSortBy] = useState('nearest')
  const { isFavorite, toggleFavorite } = useFavorites()
  const [viewMode, setViewMode] = useState('grid')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [showMap, setShowMap] = useState(true)
  const [mapBounds, setMapBounds] = useState(null)
  const [selectedEquipment, setSelectedEquipment] = useState(null)

  // Role-based management state
  const canAddEquipment =
    currentUser?.role === 'AGENCY' || currentUser?.role === 'ADMIN'
  const canManageEquipment = (eq) => {
    if (!currentUser) return false
    if (currentUser.role === 'ADMIN') return true
    if (currentUser.role === 'AGENCY') {
      return eq.ownerId === currentUser.id
    }
    return false
  }

  const [togglingId, setTogglingId] = useState(null)
  const [equipmentToDelete, setEquipmentToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [actionSuccess, setActionSuccess] = useState(null)

  // Default 4-day window starting tomorrow
  const [startDate, setStartDate] = useState(() => addDays(new Date(), 1))
  const [endDate, setEndDate] = useState(() => addDays(new Date(), 4))
  const [searchLocation, setSearchLocation] = useState('')
  const searchRequestIdRef = useRef(0)

  // Quick filter chips
  const [filterOperator, setFilterOperator] = useState(true)
  const [filterDelivery, setFilterDelivery] = useState(true)

  const fetchEquipments = useCallback((loc = '') => {
    const currentRequestId = ++searchRequestIdRef.current
    setLoading(true)
    setFetchError(null)

    const params = {}
    const trimmedLoc = typeof loc === 'string' ? loc.trim() : ''
    if (trimmedLoc) {
      params.location = trimmedLoc
    }

    equipmentApi
      .getEquipments(params)
      .then(async (res) => {
        if (currentRequestId !== searchRequestIdRef.current) return
        const raw = Array.isArray(res.data) ? res.data : res.data?.content ?? []
        if (raw.length > 0) {
          const ownerIds = [...new Set(raw.map((item) => item.ownerId).filter(Boolean))]
          let agencyMap = {}
          if (ownerIds.length > 0) {
            try {
              const agRes = await getPublicAgencies(ownerIds)
              const agList = Array.isArray(agRes.data) ? agRes.data : []
              agencyMap = Object.fromEntries(agList.map((a) => [String(a.userId), a]))
            } catch {
              // fallback if user-service is unavailable
            }
          }
          if (currentRequestId !== searchRequestIdRef.current) return
          const enriched = raw.map((item, idx) => enrichEquipment(item, idx, agencyMap))
          setEquipments(enriched)
          setSelectedEquipment(enriched[0] || null)
        } else {
          setEquipments([])
          setSelectedEquipment(null)
        }
      })
      .catch((err) => {
        if (currentRequestId !== searchRequestIdRef.current) return
        setEquipments([])
        setSelectedEquipment(null)
        setFetchError(
          err?.response?.data?.message ||
            'Unable to load equipments right now. Please check your connection and try again.'
        )
      })
      .finally(() => {
        if (currentRequestId === searchRequestIdRef.current) {
          setLoading(false)
        }
      })
  }, [])

  useEffect(() => {
    // Initial load: fetch all equipment from the backend without location filter
    fetchEquipments('')
  }, [fetchEquipments])

  const handleSearch = (params) => {
    const rawLoc = params.location ? params.location.split(',')[0].trim() : ''
    setSearchLocation(rawLoc)
    if (params.machineType) setActiveCategory(params.machineType)
    if (params.startDate) setStartDate(parseISO(params.startDate))
    if (params.endDate) setEndDate(parseISO(params.endDate))

    fetchEquipments(rawLoc)
  }

  const handleToggleAvailability = async (eq) => {
    setActionError(null)
    setActionSuccess(null)
    setTogglingId(eq.id)
    try {
      const res = await equipmentApi.updateAvailability(eq.id, !eq.isAvailable)
      const updated = res.data
      setEquipments((prev) =>
        prev.map((item) =>
          item.id === eq.id
            ? enrichEquipment(
                { ...item, ...updated, isAvailable: updated?.isAvailable ?? !eq.isAvailable },
                0
              )
            : item
        )
      )
      setActionSuccess(
        `"${eq.name}" est maintenant ${!eq.isAvailable ? 'disponible' : 'indisponible'}.`
      )
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          'Impossible de modifier la disponibilité de cet équipement.'
      )
    } finally {
      setTogglingId(null)
    }
  }

  const confirmDeleteEquipment = async () => {
    if (!equipmentToDelete) return
    setDeleting(true)
    setActionError(null)
    setActionSuccess(null)
    try {
      await equipmentApi.deleteEquipment(equipmentToDelete.id)
      setEquipments((prev) => prev.filter((item) => item.id !== equipmentToDelete.id))
      if (selectedEquipment?.id === equipmentToDelete.id) {
        setSelectedEquipment(null)
      }
      setActionSuccess(`"${equipmentToDelete.name}" a été supprimé.`)
      setEquipmentToDelete(null)
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          'Impossible de supprimer cet équipement.'
      )
    } finally {
      setDeleting(false)
    }
  }

  const categoryCounts = useMemo(() => {
    const base = equipments.filter(
      (e) => isEquipmentApproved(e.id) && e.isAvailable !== false && !isEquipmentBooked(e.id)
    )
    const counts = { ALL: base.length }
    for (const eq of base) {
      if (eq.category) {
        counts[eq.category] = (counts[eq.category] || 0) + 1
      }
    }
    return counts
  }, [equipments])

  const filtered = useMemo(() => {
    let base = equipments.filter((e) => isEquipmentApproved(e.id))
    if (activeCategory !== 'ALL') {
      base = base.filter((e) => e.category === activeCategory)
    }

    if (availableOnly) {
      base = base.filter((e) => e.isAvailable !== false)
    }

    if (mapBounds) {
      base = base.filter((e) => {
        const coords = resolveEquipmentCoords(e)
        if (!coords) return true
        const [lat, lng] = coords
        return (
          lat >= mapBounds.south &&
          lat <= mapBounds.north &&
          lng >= mapBounds.west &&
          lng <= mapBounds.east
        )
      })
    }

    return [...base].sort((a, b) => {
      if (sortBy === 'price-asc') return (a.pricePerDay ?? 0) - (b.pricePerDay ?? 0)
      if (sortBy === 'price-desc') return (b.pricePerDay ?? 0) - (a.pricePerDay ?? 0)
      if (sortBy === 'rating') return (b.rating ?? 0) - (a.rating ?? 0)
      return 0
    })
  }, [equipments, activeCategory, sortBy, availableOnly, mapBounds])

  const dateSubtitle =
    startDate && endDate
      ? `${format(startDate, 'd')} – ${format(endDate, 'd MMMM')}`
      : 'Flexible dates'

  return (
    <Layout>
      <HeroSection
        onSearch={handleSearch}
        initialStartDate={startDate ? format(startDate, 'yyyy-MM-dd') : ''}
        initialEndDate={endDate ? format(endDate, 'yyyy-MM-dd') : ''}
      />

      {/* ── CATEGORY TABS (Clean Underline Style) ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-4">
        <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide border-b border-gray-200 dark:border-white/10">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id
            const count = categoryCounts[cat.id] ?? 0
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 py-2.5 text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer border-b-2 -mb-px ${
                  active
                    ? 'border-[#1B6B3A] dark:border-emerald-400 text-gray-900 dark:text-white font-semibold'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 font-medium'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active
                      ? 'text-[#1B6B3A] dark:text-emerald-400 font-semibold'
                      : 'text-gray-400 dark:text-gray-500 font-normal'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* ── MAIN CATALOG WORKSPACE ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
        <div>
            {/* Results Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-gray-900">
                  {filtered.length} machine{filtered.length !== 1 ? 's' : ''} available
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {searchLocation ? `Location matching "${searchLocation}"` : 'All locations'} · {dateSubtitle}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {canAddEquipment && (
                  <button
                    type="button"
                    onClick={() => navigate('/agency/equipments/new')}
                    className="inline-flex items-center gap-1.5 bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus size={14} />
                    Ajouter un équipement
                  </button>
                )}
                {/* Grid / List toggle */}
                <div className="inline-flex bg-white border border-gray-200 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[#EDF7F0] text-[#1B6B3A]'
                        : 'text-gray-400 hover:text-gray-700'
                    }`}
                    aria-label="Grid view"
                  >
                    <LayoutGrid size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-[#EDF7F0] text-[#1B6B3A]'
                        : 'text-gray-400 hover:text-gray-700'
                    }`}
                    aria-label="List view"
                  >
                    <List size={15} />
                  </button>
                </div>

                {/* Sort select */}
                <CustomSelect
                  variant="compact"
                  value={sortBy}
                  onChange={setSortBy}
                  options={[
                    { value: 'nearest', label: 'Sort: Nearest' },
                    { value: 'price-asc', label: 'Sort: Price ↑' },
                    { value: 'price-desc', label: 'Sort: Price ↓' },
                    { value: 'rating', label: 'Sort: Top rated' },
                  ]}
                />
                {/* Available only toggle */}
                <button
                  type="button"
                  onClick={() => setAvailableOnly((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    availableOnly
                      ? 'bg-[#EDF7F0] dark:bg-emerald-950/60 border-[#1B6B3A] dark:border-emerald-500/60 text-[#1B6B3A] dark:text-emerald-300'
                      : 'bg-white dark:bg-[#131D17] border-gray-200 dark:border-white/15 text-gray-600 dark:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  Available only
                </button>

                {/* Map toggle */}
                <button
                  type="button"
                  onClick={() => setShowMap((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    showMap
                      ? 'bg-[#EDF7F0] dark:bg-emerald-950/60 border-[#1B6B3A] dark:border-emerald-500/60 text-[#1B6B3A] dark:text-emerald-300'
                      : 'bg-white dark:bg-[#131D17] border-gray-200 dark:border-white/15 text-gray-600 dark:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  <MapIcon size={13} />
                  {showMap ? 'Hide map' : 'Show map'}
                </button>
              </div>
            </div>

            {/* Action Feedback Banners */}
            {actionError && (
              <div className="mb-4 flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                <AlertCircle size={15} className="shrink-0" />
                <span>{actionError}</span>
              </div>
            )}
            {actionSuccess && (
              <div className="mb-4 flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>{actionSuccess}</span>
              </div>
            )}

            {/* Interactive Leaflet + OpenStreetMap Filter */}
            {showMap && !loading && (
              <EquipmentMap
                equipments={equipments}
                selectedEquipment={selectedEquipment}
                onSelectEquipment={setSelectedEquipment}
                onOpenDetail={(item) => navigate(`/equipments/${item.id}`)}
                mapBounds={mapBounds}
                onApplyBounds={(b) => setMapBounds(b)}
                onClearBounds={() => setMapBounds(null)}
              />
            )}

            {/* Machine Cards Grid / List */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-white dark:bg-[#111A15] rounded-2xl border border-gray-200/80 dark:border-white/10 h-80 animate-pulse"
                  />
                ))}
              </div>
            ) : fetchError ? (
              <div className="bg-white dark:bg-[#111A15] rounded-2xl border border-red-200 dark:border-red-900/50 p-10 text-center space-y-3">
                <AlertCircle size={28} className="text-red-500 mx-auto" />
                <p className="font-display font-bold text-gray-900 dark:text-white text-lg">
                  Unable to load equipments
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                  {fetchError}
                </p>
                <button
                  type="button"
                  onClick={() => fetchEquipments(searchLocation)}
                  className="bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-white dark:bg-[#111A15] rounded-2xl border border-gray-200/80 dark:border-white/10 p-12 text-center">
                <p className="font-display font-bold text-gray-800 dark:text-white text-lg">
                  {equipments.length === 0
                    ? 'No machines available yet'
                    : 'No machines in this category'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 mb-4">
                  {equipments.length === 0
                    ? 'No matching equipment was returned by the server.'
                    : 'Try switching back to All categories or clearing filters.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (equipments.length === 0) {
                      setSearchLocation('')
                      fetchEquipments('')
                    } else {
                      setActiveCategory('ALL')
                      setAvailableOnly(false)
                      setMapBounds(null)
                    }
                  }}
                  className="bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  {equipments.length === 0 ? 'Refresh catalog' : 'Show all machines'}
                </button>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                    : 'space-y-4'
                }
              >
                {filtered.map((eq) => (
                  <MachineCard
                    key={eq.id}
                    eq={eq}
                    listView={viewMode === 'list'}
                    favorite={isFavorite(eq.id)}
                    onToggleFavorite={toggleFavorite}
                    onOpenDetail={() => navigate(`/equipments/${eq.id}`)}
                    canManage={canManageEquipment(eq)}
                    onEdit={(item) => navigate(`/agency/equipments/${item.id}/edit`)}
                    onDelete={(item) => setEquipmentToDelete(item)}
                    onToggleAvailability={handleToggleAvailability}
                    togglingId={togglingId}
                  />
                ))}
              </div>
            )}

            {/* Show more */}
            {!loading && filtered.length > 0 && (
              <div className="text-center mt-7">
                <button
                  type="button"
                  className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 text-xs font-semibold px-5 py-2.5 rounded-full shadow-2xs transition-colors cursor-pointer"
                >
                  Show more machines ↓
                </button>
              </div>
            )}
        </div>
      </section>

      {/* Delete Confirmation Modal */}
      {equipmentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <h3 className="font-display text-lg font-bold text-gray-900 mb-2">
              Supprimer l&apos;équipement ?
            </h3>
            <p className="text-sm text-gray-600 mb-5">
              Voulez-vous vraiment supprimer{' '}
              <span className="font-semibold text-gray-900">
                {equipmentToDelete.name}
              </span>{' '}
              ? Cette action est irréversible.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setEquipmentToDelete(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteEquipment}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {deleting ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
