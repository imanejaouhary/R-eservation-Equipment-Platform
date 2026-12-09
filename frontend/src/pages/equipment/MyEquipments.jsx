import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Layout from '../../components/Layout'
import OwnerBookingsSection from '../../components/OwnerBookingsSection'
import AgencyPaymentsSection from '../../components/AgencyPaymentsSection'
import { equipmentApi } from '../../api/equipmentApi'
import { getEquipmentApproval } from '../../utils/equipmentApprovals'
import { useAuth } from '../../context/AuthContext'
import { normalizeRole } from '../../utils/roleRoutes'
import { CATEGORY_LABELS, getEquipmentImage } from '../../data/equipmentAssets'
import {
  Tractor,
  Plus,
  Search,
  AlertCircle,
  Loader2,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
  UserCheck,
  AlertTriangle,
  X,
  CheckCircle2,
  Gauge,
  Calendar,
  Zap,
} from 'lucide-react'

// Strict validation helper matching parsePositiveSafeInteger in EditEquipment.jsx
function parsePositiveSafeInteger(val) {
  if (val === null || val === undefined || typeof val === 'boolean' || val === '') {
    return null
  }
  if (typeof val !== 'number' && typeof val !== 'string') {
    return null
  }
  const str = String(val).trim()
  if (!/^\d+$/.test(str)) {
    return null
  }
  const num = Number(str)
  if (Number.isSafeInteger(num) && num > 0) {
    return num
  }
  return null
}

function isValidOwnerId(id) {
  return parsePositiveSafeInteger(id) !== null
}

export default function MyEquipments({ ownerId = null }) {
  const navigate = useNavigate()
  const { currentUser, syncCurrentUser } = useAuth()
  const userRole = normalizeRole(currentUser?.role)
  const agencyStatus = currentUser?.agencyVerificationStatus ?? 'PENDING'
  const isAgencyRestricted = userRole === 'AGENCY' && agencyStatus !== 'VERIFIED'
  const [equipments, setEquipments] = useState([])
  const [activeTab, setActiveTab] = useState('fleet')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL')

  // Pagination (Spring Page is 0-indexed)
  const [page, setPage] = useState(0)
  const [pageSize] = useState(8)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  // Global agency statistics (independent of search filters and current page)
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    unavailable: 0,
  })

  // ── Custom Delete Confirmation Modal State ──
  const [equipmentToDelete, setEquipmentToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [actionSuccessMessage, setActionSuccessMessage] = useState(null)
  const [actionErrorMessage, setActionErrorMessage] = useState(null)

  // ── Availability Update State (per-equipment loading) ──
  const [updatingAvailabilityId, setUpdatingAvailabilityId] = useState(null)

  const isOwnerValid = isValidOwnerId(ownerId)

  // 1. Fetch Global Agency Statistics (only when a strictly valid positive integer ownerId is present)
  const fetchGlobalStats = useCallback(async () => {
    const validatedOwnerId = parsePositiveSafeInteger(ownerId)
    if (!validatedOwnerId) {
      setStats({ total: 0, available: 0, unavailable: 0 })
      return
    }

    try {
      // Query total, available, and unavailable counts in parallel using size=1
      const [totalRes, availRes, unavailRes] = await Promise.all([
        equipmentApi.getEquipments({ ownerId: validatedOwnerId, size: 1 }),
        equipmentApi.getEquipments({ ownerId: validatedOwnerId, isAvailable: true, size: 1 }),
        equipmentApi.getEquipments({ ownerId: validatedOwnerId, isAvailable: false, size: 1 }),
      ])

      const total = totalRes.data?.totalElements ?? (Array.isArray(totalRes.data) ? totalRes.data.length : 0)
      const available = availRes.data?.totalElements ?? (Array.isArray(availRes.data) ? availRes.data.length : 0)
      const unavailable = unavailRes.data?.totalElements ?? (Array.isArray(unavailRes.data) ? unavailRes.data.length : 0)

      setStats({
        total,
        available,
        unavailable,
      })
    } catch {
      // Clear stats on API failure to prevent displaying stale metrics
      setStats({ total: 0, available: 0, unavailable: 0 })
    }
  }, [ownerId])

  // 2. Fetch Equipment List (only when a strictly valid positive integer ownerId is present)
  const fetchEquipments = useCallback(
    async (pageOverride) => {
      const validatedOwnerId = parsePositiveSafeInteger(ownerId)
      if (!validatedOwnerId) {
        setLoading(false)
        setEquipments([])
        setTotalPages(0)
        setTotalElements(0)
        setStats({ total: 0, available: 0, unavailable: 0 })
        return
      }

      const targetPage = typeof pageOverride === 'number' ? pageOverride : page

      setLoading(true)
      setError(null)

      try {
        const params = {
          ownerId: validatedOwnerId,
          page: targetPage,
          size: pageSize,
        }

        if (searchQuery.trim()) {
          params.search = searchQuery.trim()
        }

        if (statusFilter !== 'ALL') {
          params.status = statusFilter
        }

        if (availabilityFilter !== 'ALL') {
          params.isAvailable = availabilityFilter === 'AVAILABLE'
        }

        const res = await equipmentApi.getEquipments(params)
        const data = res.data

        if (data && Array.isArray(data.content)) {
          setEquipments(data.content)
          setTotalPages(data.totalPages || 0)
          setTotalElements(data.totalElements || 0)

          // Adjust page if current page exceeds totalPages after item deletion
          if (data.totalPages > 0 && targetPage >= data.totalPages) {
            setPage(data.totalPages - 1)
          }
        } else if (Array.isArray(data)) {
          setEquipments(data)
          setTotalPages(1)
          setTotalElements(data.length)
        } else {
          setEquipments([])
          setTotalPages(0)
          setTotalElements(0)
        }
      } catch (err) {
        const isServiceDown = !err.response || err.response.status >= 500
        const msg = isServiceDown
          ? "The equipment catalog is temporarily unavailable. Your bookings, payments, and account settings remain accessible — please try again in a moment."
          : err.response?.data?.message ||
            "We couldn't load your equipment list right now. Please try again."
        setError(msg)
        setEquipments([])
        setStats({ total: 0, available: 0, unavailable: 0 })
      } finally {
        setLoading(false)
      }
    },
    [ownerId, page, pageSize, searchQuery, statusFilter, availabilityFilter]
  )

  useEffect(() => {
    syncCurrentUser?.()
  }, [syncCurrentUser])

  useEffect(() => {
    fetchGlobalStats()
  }, [fetchGlobalStats])

  useEffect(() => {
    fetchEquipments()
  }, [fetchEquipments])

  // Auto-dismiss success notification after 5 seconds
  useEffect(() => {
    if (!actionSuccessMessage) return
    const timer = setTimeout(() => {
      setActionSuccessMessage(null)
    }, 5000)
    return () => clearTimeout(timer)
  }, [actionSuccessMessage])

  // Auto-dismiss error notification after 7 seconds
  useEffect(() => {
    if (!actionErrorMessage) return
    const timer = setTimeout(() => {
      setActionErrorMessage(null)
    }, 7000)
    return () => clearTimeout(timer)
  }, [actionErrorMessage])

  const handleRefreshAll = () => {
    syncCurrentUser?.()
    fetchGlobalStats()
    fetchEquipments()
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(0)
    setSearchQuery(searchTerm)
  }

  const handleResetFilters = () => {
    setSearchTerm('')
    setSearchQuery('')
    setStatusFilter('ALL')
    setAvailabilityFilter('ALL')
    setPage(0)
  }

  const handleAddEquipment = () => {
    if (isAgencyRestricted) return
    navigate('/agency/equipments/new')
  }

  const handleEdit = (eq) => {
    if (isAgencyRestricted || !eq?.id) return
    navigate(`/agency/equipments/${eq.id}/edit`)
  }

  // ── TOGGLE GENERAL RENTAL AVAILABILITY ──
  const handleToggleAvailability = async (eq) => {
    if (!eq || isAgencyRestricted) return

    // 1. Concurrency guard: block any new availability request while another is in progress,
    // and block while a deletion workflow is active
    if (updatingAvailabilityId !== null || deleting || equipmentToDelete !== null) {
      return
    }

    const validOwnerId = parsePositiveSafeInteger(ownerId)
    const validEqId = parsePositiveSafeInteger(eq.id)
    const validEqOwnerId = parsePositiveSafeInteger(eq.ownerId)

    // 2. Strict ID parsing and agency ownership verification
    if (!validOwnerId || !validEqId || !validEqOwnerId || validEqOwnerId !== validOwnerId) {
      setActionErrorMessage('Permission denied: You can only modify equipment belonging to your agency.')
      return
    }

    const isOperational = eq.status === 'OPERATIONAL'
    const newAvailability = !eq.isAvailable

    // 3. Business rule check:
    // When status is MAINTENANCE or OUT_OF_SERVICE, availability cannot be set to true
    if (newAvailability && !isOperational) {
      setActionErrorMessage(
        `Cannot activate general availability for equipment with status "${eq.status}". Operational status must be OPERATIONAL.`
      )
      return
    }

    setActionErrorMessage(null)
    setActionSuccessMessage(null)
    setUpdatingAvailabilityId(validEqId)

    try {
      // 4. Exclusively call backend PATCH endpoint via equipmentApi.updateAvailability
      await equipmentApi.updateAvailability(validEqId, newAvailability)

      // 5. Notify success only after backend confirmation
      const availabilityLabel = newAvailability ? 'Available' : 'Unavailable'
      setActionSuccessMessage(
        `General rental availability for "${eq.name}" (#${validEqId}) updated to ${availabilityLabel}. (Actual booking availability remains subject to reservation calendar).`
      )

      // 6. Calculate pagination adjustment if the item is now filtered out and was last on page
      let targetPage = page
      if (availabilityFilter !== 'ALL' && equipments.length === 1 && page > 0) {
        targetPage = page - 1
        setPage(targetPage)
      }

      // 7. AWAIT the complete refresh of both global stats and equipment list
      // BEFORE resetting updatingAvailabilityId so UI actions remain safely locked until fresh data is loaded
      await Promise.all([
        fetchGlobalStats(),
        fetchEquipments(targetPage),
      ])
    } catch (err) {
      console.error('Failed to update availability:', err)
      const backendMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        (typeof err?.response?.data === 'string' ? err.response.data : null) ||
        'Failed to update general rental availability. Please try again.'
      setActionErrorMessage(backendMessage)
    } finally {
      setUpdatingAvailabilityId(null)
    }
  }

  // ── DELETE MODAL WORKFLOW ──
  const promptDelete = (eq) => {
    if (!eq || isAgencyRestricted) return
    // Prevent delete prompt if an availability update or another deletion is in progress
    if (updatingAvailabilityId !== null || deleting) return
    setDeleteError(null)

    const validOwnerId = parsePositiveSafeInteger(ownerId)
    const validEqId = parsePositiveSafeInteger(eq.id)
    const validEqOwnerId = parsePositiveSafeInteger(eq.ownerId)

    if (!validOwnerId || !validEqId || !validEqOwnerId || validEqOwnerId !== validOwnerId) {
      setError('Permission denied: You can only delete equipment belonging to your agency.')
      return
    }

    setEquipmentToDelete(eq)
  }

  const cancelDelete = () => {
    if (deleting) return
    setEquipmentToDelete(null)
    setDeleteError(null)
  }

  const confirmDelete = async () => {
    if (!equipmentToDelete || deleting || updatingAvailabilityId !== null || isAgencyRestricted) return

    const validOwnerId = parsePositiveSafeInteger(ownerId)
    const validEqId = parsePositiveSafeInteger(equipmentToDelete.id)
    const validEqOwnerId = parsePositiveSafeInteger(equipmentToDelete.ownerId)

    // Safety guard: frontend validation
    if (!validOwnerId || !validEqId || !validEqOwnerId || validEqOwnerId !== validOwnerId) {
      setDeleteError('Validation failed: Invalid equipment or agency identity.')
      return
    }

    setDeleting(true)
    setDeleteError(null)

    try {
      // 1. Call backend DELETE endpoint
      await equipmentApi.deleteEquipment(validEqId)

      const deletedName = equipmentToDelete.name

      // 2. Close modal only after backend confirmation
      setEquipmentToDelete(null)

      // 3. Display success message
      setActionSuccessMessage(`Machinery "${deletedName}" (#${validEqId}) was permanently removed.`)

      // 4. Handle pagination adjustment if this was the last item on the current page
      let targetPage = page
      if (equipments.length === 1 && page > 0) {
        targetPage = page - 1
        setPage(targetPage)
      }

      // 5. AWAIT complete refresh of stats and equipment list BEFORE resetting deleting state
      await Promise.all([
        fetchGlobalStats(),
        fetchEquipments(targetPage),
      ])
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (typeof err.response?.data === 'string' ? err.response.data : null) ||
        err.message ||
        'Failed to delete equipment. Please try again or check backend logs.'
      setDeleteError(msg)
    } finally {
      setDeleting(false)
    }
  }

  const hasActiveFilters = searchQuery || statusFilter !== 'ALL' || availabilityFilter !== 'ALL'

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* ── HEADER ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B6B3A] dark:text-emerald-400 uppercase tracking-wider mb-1">
              <Tractor size={15} />
              <span>Agency Fleet Management</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-gray-900">
              My Machinery Fleet
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
              {isOwnerValid
                ? `Managing equipment catalog for Agency Owner #${ownerId}`
                : 'Manage your agricultural machines, pricing, operational state and general rental availability'}
            </p>
          </div>

          {isOwnerValid && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleRefreshAll}
                disabled={loading}
                title="Refresh equipment list"
                className="p-2.5 rounded-xl border border-gray-200/90 bg-white hover:bg-gray-50 dark:hover:bg-[#19261E] text-gray-600 transition-colors shadow-2xs cursor-pointer"
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              </button>
              {!isAgencyRestricted && (
                <button
                  type="button"
                  onClick={handleAddEquipment}
                  className="inline-flex items-center gap-2 bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-xs cursor-pointer"
                >
                  <Plus size={16} />
                  <span>Add equipment</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── OWNER TABS (My Fleet / Incoming Bookings) ── */}
        {isOwnerValid && (
          <div className="flex items-center gap-2 mb-6 border-b border-gray-200/80 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('fleet')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'fleet'
                  ? 'bg-[#1B6B3A] text-white shadow-xs'
                  : 'bg-white border border-gray-200 text-gray-600 hover:text-gray-900'
              }`}
            >
              My Fleet
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'bookings'
                  ? 'bg-[#1B6B3A] text-white shadow-xs'
                  : 'bg-white border border-gray-200 text-gray-600 hover:text-gray-900'
              }`}
            >
              Incoming Bookings
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'payments'
                  ? 'bg-[#1B6B3A] text-white shadow-xs'
                  : 'bg-white border border-gray-200 text-gray-600 hover:text-gray-900'
              }`}
            >
              Payments
            </button>
          </div>
        )}

        {activeTab === 'bookings' && isOwnerValid ? (
          <OwnerBookingsSection ownerId={ownerId} />
        ) : activeTab === 'payments' && isOwnerValid ? (
          <AgencyPaymentsSection ownerId={ownerId} />
        ) : (
          <>

        {/* ── AGENCY VERIFICATION RESTRICTION BANNER ── */}
        {isOwnerValid && isAgencyRestricted && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 flex items-start gap-3 text-xs shadow-2xs">
            <AlertTriangle size={18} className="shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
            <div>
              <div className="font-bold text-sm text-amber-900 dark:text-amber-100">
                {agencyStatus === 'SUSPENDED'
                  ? 'Agency account suspended'
                  : 'Agency pending administrator approval'}
              </div>
              <p className="mt-1 text-amber-800 dark:text-amber-200/90 leading-relaxed">
                {agencyStatus === 'SUSPENDED'
                  ? 'Your agency account is currently suspended. Adding, editing, deleting, and changing equipment availability are disabled.'
                  : 'Your agency is awaiting administrator verification. You will be able to add, edit, delete, and manage equipment availability once approved.'}
              </p>
            </div>
          </div>
        )}

        {/* ── ACTION SUCCESS NOTIFICATION ── */}
        {actionSuccessMessage && (
          <div className="mb-6 p-4 rounded-xl bg-[#EDF7F0] border border-emerald-200 dark:border-emerald-800/70 text-[#1B6B3A] dark:text-emerald-300 flex items-center justify-between gap-3 text-xs shadow-2xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={18} className="shrink-0" />
              <span className="font-medium text-emerald-900 dark:text-emerald-100">{actionSuccessMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionSuccessMessage(null)}
              className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-emerald-100 p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer"
              aria-label="Close notification"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* ── ACTION ERROR NOTIFICATION ── */}
        {actionErrorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3 text-xs shadow-2xs">
            <div className="flex items-center gap-2.5">
              <AlertCircle size={18} className="shrink-0 text-rose-600 dark:text-rose-400" />
              <span className="font-medium text-rose-900 dark:text-rose-100">{actionErrorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionErrorMessage(null)}
              className="text-rose-700 dark:text-rose-300 hover:text-rose-950 dark:hover:text-rose-100 p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors cursor-pointer"
              aria-label="Close notification"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* ── STATE: PENDING USER / AGENCY INTEGRATION ── */}
        {!isOwnerValid ? (
          <div className="bg-white rounded-2xl border border-gray-200/90 p-8 sm:p-12 text-center shadow-2xs">
            <div className="w-16 h-16 rounded-2xl bg-[#EDF7F0] text-[#1B6B3A] flex items-center justify-center mx-auto mb-4 ring-8 ring-[#EDF7F0]/50">
              <UserCheck size={32} />
            </div>
            <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold px-3 py-1 rounded-full mb-3">
              Awaiting User Module Integration
            </span>
            <h2 className="font-display text-xl font-bold text-gray-900">
              Agency Identification Required
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 max-w-lg mx-auto mt-2 leading-relaxed">
              No authenticated Agency Owner was detected (<code className="bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded text-xs font-mono">ownerId: {String(ownerId)}</code>). To ensure strict data privacy, machinery belonging to other owners is not displayed.
            </p>
            <div className="mt-6 pt-6 border-t border-gray-100 max-w-md mx-auto text-left text-xs text-gray-600 space-y-2 bg-[#F6F7F2] p-4 rounded-xl">
              <div className="font-semibold text-gray-800 flex items-center gap-1.5">
                <AlertCircle size={14} className="text-[#1B6B3A]" />
                Next integration step:
              </div>
              <p>
                Once authentication and user sessions are linked, passing a positive safe integer <code className="text-[#1B6B3A] font-mono">ownerId={`{currentUser.id}`}</code> will automatically load and isolate your agency fleet.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* ── METRIC TILES ── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Total fleet
                </div>
                <div className="font-display font-extrabold text-2xl sm:text-3xl text-gray-900 mt-1">
                  {stats.total}
                </div>
                <div className="text-[11px] text-gray-400 mt-1">
                  All machinery registered under your agency
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                    Available for rent
                  </span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>
                <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#1B6B3A] dark:text-emerald-400 mt-1">
                  {stats.available}
                </div>
                <div className="text-[11px] text-gray-400 mt-1">
                  General status open for rental listing
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                    Unavailable / Maint.
                  </span>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                </div>
                <div className="font-display font-extrabold text-2xl sm:text-3xl text-amber-900 dark:text-amber-200 mt-1">
                  {stats.unavailable}
                </div>
                <div className="text-[11px] text-gray-400 mt-1">
                  Flagged unavailable or undergoing maintenance
                </div>
              </div>
            </div>

            {/* ── SEARCH & FILTER CONTROLS ── */}
            <div className="bg-white rounded-2xl border border-gray-200/90 p-4 mb-6 shadow-2xs">
              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                {/* Search Input */}
                <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search within your machines by name, description or city..."
                      className="w-full bg-[#F6F7F2] border border-gray-200/90 rounded-xl pl-9 pr-3.5 py-2 text-xs sm:text-sm font-medium text-gray-800 placeholder-gray-400 outline-none focus:border-[#1B6B3A] transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors cursor-pointer shadow-2xs"
                  >
                    Search
                  </button>
                </form>

                {/* Quick Filters */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <SlidersHorizontal size={14} className="text-gray-400" />
                    <span>Filters:</span>
                  </div>

                  {/* Status Filter */}
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value)
                      setPage(0)
                    }}
                    className="bg-white border border-gray-200/90 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-700 outline-none cursor-pointer focus:border-[#1B6B3A]"
                  >
                    <option value="ALL">All states</option>
                    <option value="OPERATIONAL">Operational</option>
                    <option value="MAINTENANCE">Maintenance</option>
                    <option value="OUT_OF_SERVICE">Out of service</option>
                  </select>

                  {/* Availability Filter */}
                  <select
                    value={availabilityFilter}
                    onChange={(e) => {
                      setAvailabilityFilter(e.target.value)
                      setPage(0)
                    }}
                    className="bg-white border border-gray-200/90 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-700 outline-none cursor-pointer focus:border-[#1B6B3A]"
                  >
                    <option value="ALL">All availabilities</option>
                    <option value="AVAILABLE">Available for rent</option>
                    <option value="UNAVAILABLE">Unavailable</option>
                  </select>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-xs text-gray-500 hover:text-red-600 underline font-medium px-2 py-1 cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* ── ERROR STATE ── */}
            {error && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 rounded-lg p-5 mb-6">
                <div className="flex items-start gap-3">
                  <AlertCircle size={20} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <div>
                    <h3 className="font-semibold text-sm text-amber-950 dark:text-amber-100">
                      Equipment service temporarily unavailable
                    </h3>
                    <p className="text-xs text-amber-800 dark:text-amber-200/85 mt-1 leading-relaxed">
                      {error}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRefreshAll}
                  className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-white/10 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {/* ── LOADING STATE ── */}
            {loading && (
              <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-200/90 shadow-2xs">
                <Loader2 className="animate-spin text-[#1B6B3A]" size={36} />
                <p className="text-xs font-medium text-gray-500 mt-3">
                  Loading agency fleet…
                </p>
              </div>
            )}

            {/* ── EMPTY STATE ── */}
            {!loading && !error && equipments.length === 0 && (
              <div className="bg-white rounded-2xl border border-gray-200/90 p-12 text-center shadow-2xs">
                <div className="w-14 h-14 rounded-2xl bg-[#EDF7F0] text-[#1B6B3A] flex items-center justify-center mx-auto mb-4">
                  <Tractor size={28} />
                </div>
                <h3 className="font-display text-lg font-bold text-gray-900">
                  No agricultural equipment found
                </h3>
                <p className="text-xs text-gray-500 max-w-md mx-auto mt-1 mb-5">
                  {hasActiveFilters
                    ? 'No equipment matches your current search criteria. Try clearing some filters.'
                    : 'Your agency inventory is currently empty. Start listing your first machine in the rental catalog.'}
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="bg-white border border-gray-200/90 hover:bg-gray-50 text-gray-700 text-xs font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
                  >
                    Clear all filters
                  </button>
                ) : !isAgencyRestricted ? (
                  <button
                    type="button"
                    onClick={handleAddEquipment}
                    className="bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-2 shadow-xs"
                  >
                    <Plus size={15} />
                    <span>Add first machine</span>
                  </button>
                ) : null}
              </div>
            )}

            {/* ── EQUIPMENT GRID LIST ── */}
            {!loading && !error && equipments.length > 0 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {equipments.map((eq) => {
                    const categoryLabel = CATEGORY_LABELS[eq.category] || eq.category
                    const isOperational = eq.status === 'OPERATIONAL'

                    return (
                      <div
                        key={eq.id}
                        className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          {/* Thumbnail Header */}
                          <div className="relative h-44 bg-gray-100 overflow-hidden">
                            <img
                              src={getEquipmentImage(eq)}
                              alt={eq.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10 pointer-events-none" />

                            {/* Top Badges */}
                            <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5 flex-wrap">
                              <span className="bg-white/95 backdrop-blur-xs text-gray-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs">
                                {categoryLabel}
                              </span>
                              {eq.instantBook === true && (
                                <span
                                  title="Instant Book metadata flag only — does not alter booking workflow"
                                  className="inline-flex items-center gap-1 bg-amber-50/95 dark:bg-amber-950/90 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-700/60 text-[10px] font-semibold px-2 py-0.5 rounded-full shadow-xs"
                                >
                                  <Zap size={10} className="text-amber-500" />
                                  Instant Book
                                </span>
                              )}
                            </div>

                            {/* Bottom Status Badges */}
                            <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs ${
                                  getEquipmentApproval(eq.id).status === 'PENDING'
                                    ? 'bg-amber-500/95 text-white'
                                    : getEquipmentApproval(eq.id).status === 'REJECTED'
                                      ? 'bg-red-600/95 text-white'
                                      : eq.isAvailable
                                        ? 'bg-[#1B6B3A]/95 text-white'
                                        : 'bg-red-600/95 text-white'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    getEquipmentApproval(eq.id).status === 'PENDING'
                                      ? 'bg-amber-200'
                                      : getEquipmentApproval(eq.id).status === 'REJECTED'
                                        ? 'bg-red-200'
                                        : eq.isAvailable
                                          ? 'bg-emerald-300'
                                          : 'bg-red-200'
                                  }`}
                                />
                                {getEquipmentApproval(eq.id).status === 'PENDING'
                                  ? 'Pending Admin Approval'
                                  : getEquipmentApproval(eq.id).status === 'REJECTED'
                                    ? 'Rejected by Admin'
                                    : eq.isAvailable
                                      ? 'Available'
                                      : 'Unavailable'}
                              </span>

                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                  isOperational
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : eq.status === 'MAINTENANCE'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-gray-200 text-gray-800'
                                }`}
                              >
                                {eq.status || 'OPERATIONAL'}
                              </span>
                            </div>
                          </div>

                          {/* Content Info */}
                          <div className="p-4">
                            {getEquipmentApproval(eq.id).status === 'REJECTED' &&
                              getEquipmentApproval(eq.id).reason && (
                                <div className="mb-3 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-[11px] text-red-700 dark:text-red-300">
                                  <span className="font-semibold">Admin feedback:</span>{' '}
                                  {getEquipmentApproval(eq.id).reason}
                                </div>
                              )}
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-display font-bold text-gray-900 text-base leading-snug line-clamp-1">
                                {eq.name}
                              </h3>
                              <div className="text-right shrink-0">
                                <span className="font-display font-extrabold text-[#1B6B3A] dark:text-emerald-400 text-base leading-none block">
                                  {eq.pricePerDay != null ? `${eq.pricePerDay.toLocaleString()} DH` : '—'}
                                </span>
                                <span className="text-[11px] text-gray-400 mt-0.5 block">
                                  per day
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                              <MapPin size={12} className="text-gray-400 shrink-0" />
                              <span className="truncate">{eq.location || 'Location unassigned'}</span>
                            </div>

                            {(eq.horsePower != null || eq.year != null) && (
                              <div className="flex items-center gap-2 flex-wrap mt-2">
                                {eq.horsePower != null && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-[#F6F7F2] text-gray-700 border border-gray-200/80 px-2 py-0.5 rounded-md">
                                    <Gauge size={11} className="text-[#1B6B3A] dark:text-emerald-400" />
                                    {eq.horsePower} hp
                                  </span>
                                )}
                                {eq.year != null && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-[#F6F7F2] text-gray-700 border border-gray-200/80 px-2 py-0.5 rounded-md">
                                    <Calendar size={11} className="text-[#1B6B3A] dark:text-emerald-400" />
                                    {eq.year}
                                  </span>
                                )}
                              </div>
                            )}

                            {eq.description && (
                              <p className="text-[11px] text-gray-600 line-clamp-2 mt-2 leading-relaxed">
                                {eq.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Actions Toolbar */}
                        <div className="px-4 py-3 bg-[#F6F7F2]/60 dark:bg-[#0B120E]/60 border-t border-gray-100 flex items-center justify-between gap-1 text-xs">
                          {(() => {
                            const isThisItemUpdating = updatingAvailabilityId === eq.id
                            const isAnyItemUpdating = updatingAvailabilityId !== null
                            const isDeletingAny = deleting || equipmentToDelete !== null
                            const approval = getEquipmentApproval(eq.id)
                            const isApprovalBlocked = approval.status !== 'APPROVED'
                            const cannotActivate = !isOperational && !eq.isAvailable
                            const isAvailabilityDisabled =
                              isAgencyRestricted || isApprovalBlocked || isAnyItemUpdating || isDeletingAny || cannotActivate

                            const titleText = isAgencyRestricted
                              ? agencyStatus === 'SUSPENDED'
                                ? 'Disabled: Your agency account is suspended.'
                                : 'Disabled: Your agency must be verified by an administrator first.'
                              : cannotActivate
                              ? `Cannot activate availability while status is ${eq.status || 'NON-OPERATIONAL'}. Set status to OPERATIONAL in Edit first.`
                              : isThisItemUpdating
                              ? 'Updating general rental availability...'
                              : isAnyItemUpdating
                              ? 'Another availability update is in progress. Please wait...'
                              : isDeletingAny
                              ? 'A deletion action is in progress. Please wait...'
                              : eq.isAvailable
                              ? 'Currently generally available for rent. Click to mark unavailable.'
                              : 'Currently generally unavailable. Click to mark available for rent.'

                            return (
                              <button
                                type="button"
                                onClick={() => handleToggleAvailability(eq)}
                                disabled={isAvailabilityDisabled}
                                title={titleText}
                                aria-label={titleText}
                                className={`inline-flex items-center gap-1.5 font-medium px-2 py-1 rounded-lg transition-colors ${
                                  cannotActivate
                                    ? 'text-gray-400 bg-gray-100/70 cursor-not-allowed opacity-60'
                                    : isThisItemUpdating
                                    ? 'text-gray-500 bg-gray-100 cursor-wait'
                                    : isAnyItemUpdating || isDeletingAny
                                    ? 'text-gray-400 bg-gray-50 cursor-not-allowed opacity-50'
                                    : eq.isAvailable
                                    ? 'text-[#1B6B3A] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-[#15572F] dark:hover:text-emerald-300 cursor-pointer'
                                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1F2E25] hover:text-gray-900 cursor-pointer'
                                }`}
                              >
                                {isThisItemUpdating ? (
                                  <Loader2 size={15} className="animate-spin text-[#1B6B3A] dark:text-emerald-400" />
                                ) : eq.isAvailable ? (
                                  <ToggleRight size={17} className={isAnyItemUpdating || isDeletingAny ? 'text-gray-400' : 'text-[#1B6B3A] dark:text-emerald-400'} />
                                ) : (
                                  <ToggleLeft size={17} className={cannotActivate || isAnyItemUpdating || isDeletingAny ? 'text-gray-300' : 'text-gray-400'} />
                                )}
                                <span className="hidden sm:inline font-semibold">
                                  {isThisItemUpdating
                                    ? 'Saving...'
                                    : eq.isAvailable
                                    ? 'Available'
                                    : 'Unavailable'}
                                </span>
                              </button>
                            )
                          })()}

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleEdit(eq)}
                              disabled={isAgencyRestricted}
                              title={
                                isAgencyRestricted
                                  ? 'Editing is disabled until your agency is verified'
                                  : 'Edit equipment details'
                              }
                              className={`inline-flex items-center gap-1 font-medium px-2 py-1 rounded transition-colors ${
                                isAgencyRestricted
                                  ? 'text-gray-400 bg-gray-50 cursor-not-allowed opacity-50'
                                  : 'text-gray-700 hover:text-[#1B6B3A] dark:hover:text-emerald-400 hover:bg-white dark:hover:bg-[#19261E] cursor-pointer'
                              }`}
                            >
                              <Edit size={13} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => promptDelete(eq)}
                              disabled={isAgencyRestricted || deleting || equipmentToDelete !== null || updatingAvailabilityId !== null}
                              title={
                                isAgencyRestricted
                                  ? 'Deletion is disabled until your agency is verified.'
                                  : updatingAvailabilityId !== null
                                  ? 'Cannot delete while an availability update is in progress.'
                                  : deleting || equipmentToDelete !== null
                                  ? 'A deletion action is in progress.'
                                  : 'Delete equipment'
                              }
                              className={`inline-flex items-center gap-1 font-medium px-2 py-1 rounded transition-colors ${
                                isAgencyRestricted || updatingAvailabilityId !== null || deleting || equipmentToDelete !== null
                                  ? 'text-gray-400 bg-gray-50 cursor-not-allowed opacity-50'
                                  : 'text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer'
                              }`}
                            >
                              <Trash2 size={13} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* ── PAGINATION CONTROLS ── */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 pb-2 text-xs text-gray-600">
                    <div>
                      Showing Page <span className="font-semibold text-gray-900">{page + 1}</span> of{' '}
                      <span className="font-semibold text-gray-900">{totalPages}</span> ({totalElements} matching filters)
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        disabled={page === 0}
                        className="p-1.5 rounded-lg border border-gray-200/90 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        aria-label="Previous page"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                        disabled={page >= totalPages - 1}
                        className="p-1.5 rounded-lg border border-gray-200/90 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        aria-label="Next page"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
          </>
        )}
      </div>

      {/* ── CUSTOM CONFIRMATION DELETE MODAL ── */}
      {equipmentToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs transition-opacity"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-gray-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 border border-red-100 dark:border-red-900/60">
                <AlertTriangle size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 id="delete-modal-title" className="font-display font-extrabold text-gray-900 text-lg">
                  Delete Equipment
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Permanent removal from your agency catalog
                </p>
              </div>
              <button
                type="button"
                onClick={cancelDelete}
                disabled={deleting}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer disabled:opacity-40"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                Are you sure you want to permanently delete{' '}
                <span className="font-bold text-gray-900 underline decoration-[#1B6B3A]/30">
                  {equipmentToDelete.name}
                </span>{' '}
                (ID: <span className="font-mono font-semibold">#{equipmentToDelete.id}</span>)?
              </p>

              <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200/80 dark:border-red-800/70 rounded-xl text-xs text-red-800 dark:text-red-200 leading-relaxed flex items-start gap-2.5">
                <AlertCircle size={16} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block text-red-900 dark:text-red-100">Warning: Irreversible Action</span>
                  This machinery will be deleted from the database. It will immediately cease to be available for future bookings.
                </div>
              </div>

              {deleteError && (
                <div className="p-3 bg-red-100/70 dark:bg-red-950/60 border border-red-300 dark:border-red-800 rounded-xl text-xs text-red-900 dark:text-red-200 font-medium flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-700 dark:text-red-400" />
                  <span>{deleteError}</span>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 sm:p-6 bg-[#F6F7F2]/80 dark:bg-[#0B120E]/80 border-t border-gray-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={cancelDelete}
                disabled={deleting}
                className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 dark:hover:bg-[#19261E] text-gray-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting || updatingAvailabilityId !== null}
                className="bg-red-600 hover:bg-red-700 disabled:bg-red-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-xs inline-flex items-center gap-2 cursor-pointer"
              >
                {deleting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Deleting equipment…</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    <span>Delete equipment</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
