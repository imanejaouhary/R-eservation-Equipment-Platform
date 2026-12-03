import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { equipmentApi } from '../../api/equipmentApi'
import { CATEGORY_LABELS, getEquipmentImage } from '../../data/equipmentAssets'
import {
  parsePositiveSafeInteger,
  fetchAllAgencyEquipments,
  computeFleetSummary,
} from './fleetSummaryUtils'
import {
  Tractor,
  Plus,
  RefreshCw,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Wrench,
  AlertTriangle,
  ArrowRight,
  Edit,
  MapPin,
  ShieldAlert,
  Layers,
} from 'lucide-react'

const EMPTY_SUMMARY = {
  total: 0,
  operationalCount: 0,
  maintenanceCount: 0,
  outOfServiceCount: 0,
  availableCount: 0,
  availabilityRate: 0,
  categoryBreakdown: [],
  needsAttentionTotal: 0,
  needsAttentionItems: [],
}

export default function FleetSummaryWidget({
  ownerId = null,
  compact = false,
  canManage = true,
  preloadedSummary = null,
  externalLoading = false,
  externalError = null,
  onRefresh = null,
  onNavigateFleet = null,
  onNavigateAdd = null,
  onNavigateEdit = null,
}) {
  const navigate = useNavigate()
  const validOwnerId = parsePositiveSafeInteger(ownerId)
  const isControlled =
    preloadedSummary !== null || Boolean(externalLoading) || externalError !== null

  const [refreshTick, setRefreshTick] = useState(0)
  const [manualRefreshing, setManualRefreshing] = useState(false)
  const [state, setState] = useState({
    resolvedForOwnerId: null,
    summary: EMPTY_SUMMARY,
    error: null,
  })
  const requestIdRef = useRef(0)

  const goToFleet = () => {
    if (onNavigateFleet) onNavigateFleet()
    else navigate('/agency/equipments')
  }

  const goToAdd = () => {
    if (onNavigateAdd) onNavigateAdd()
    else navigate('/agency/equipments/new')
  }

  const goToEdit = (equipmentId) => {
    const validEqId = parsePositiveSafeInteger(equipmentId)
    if (!validEqId) return
    if (onNavigateEdit) onNavigateEdit(validEqId)
    else navigate(`/agency/equipments/${validEqId}/edit`)
  }

  const handleRefresh = () => {
    if (isControlled) {
      if (onRefresh) onRefresh()
      return
    }
    if (!validOwnerId) return
    setManualRefreshing(true)
    setRefreshTick((t) => t + 1)
  }

  useEffect(() => {
    if (isControlled || !validOwnerId) {
      return undefined
    }

    const reqId = ++requestIdRef.current
    let cancelled = false

    fetchAllAgencyEquipments(equipmentApi.getEquipments, validOwnerId)
      .then((items) => {
        if (cancelled || reqId !== requestIdRef.current) return
        setState({
          resolvedForOwnerId: validOwnerId,
          summary: computeFleetSummary(items),
          error: null,
        })
      })
      .catch((err) => {
        if (cancelled || reqId !== requestIdRef.current) return
        const msg =
          err?.response?.data?.message ||
          (typeof err?.response?.data === 'string' ? err.response.data : null) ||
          err?.message ||
          'Unable to load fleet summary.'
        setState({
          resolvedForOwnerId: validOwnerId,
          summary: EMPTY_SUMMARY,
          error: msg,
        })
      })
      .finally(() => {
        if (!cancelled && reqId === requestIdRef.current) {
          setManualRefreshing(false)
        }
      })


  return () => {
      cancelled = true
    }
  }, [isControlled, validOwnerId, refreshTick])

  const loading = isControlled
    ? Boolean(externalLoading)
    : Boolean(validOwnerId) && (manualRefreshing || state.resolvedForOwnerId !== validOwnerId)
  const summary = isControlled
    ? (preloadedSummary ?? EMPTY_SUMMARY)
    : state.resolvedForOwnerId === validOwnerId
      ? state.summary
      : EMPTY_SUMMARY
  const error = isControlled
    ? externalError
    : state.resolvedForOwnerId === validOwnerId
      ? state.error
      : null

  // ── INVALID / MISSING OWNER GUARD ──
  if (!validOwnerId) {

  return (
      <section className="bg-white rounded-2xl border border-gray-200/90 p-6 shadow-2xs">
        <div className="flex items-start gap-3 text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 rounded-xl p-4">
          <ShieldAlert size={18} className="shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
          <div>
            <h3 className="font-display font-bold text-sm text-amber-900 dark:text-amber-100">
              Agency Identification Required
            </h3>
            <p className="mt-1 text-amber-800 dark:text-amber-200/90 leading-relaxed">
              A valid authenticated agency <code className="font-mono bg-white/70 dark:bg-black/30 px-1 py-0.5 rounded">ownerId</code> is required to display fleet metrics.
            </p>
          </div>
        </div>
      </section>
    )
  }

  // ── COMPACT MODE (embedded inside DashboardSlot) ──
  if (compact) {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-8">
          <Loader2 size={24} className="animate-spin text-[#1B6B3A] dark:text-emerald-400" />
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-2">
            Loading fleet insights…
          </p>
        </div>
      )
    }

    if (error) {
      return (
        <div className="flex items-start gap-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 rounded-xl p-4 text-xs">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="font-bold text-sm">Failed to load fleet insights</div>
            <p className="mt-0.5">{error}</p>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={handleRefresh}
              className="font-semibold underline hover:text-red-900 dark:hover:text-red-100 cursor-pointer shrink-0"
            >
              Retry
            </button>
          )}
        </div>
      )
    }

    if (summary.total === 0) {
      return (
        <div className="text-center py-6 px-4 bg-[#F6F7F2] rounded-xl border border-dashed border-gray-200">
          <div className="w-10 h-10 rounded-xl bg-[#EDF7F0] text-[#1B6B3A] dark:text-emerald-400 flex items-center justify-center mx-auto mb-2.5">
            <Tractor size={20} />
          </div>
          <h3 className="font-display font-bold text-sm text-gray-900">
            No equipment registered yet
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto mt-1 mb-4">
            {canManage
              ? 'Add your first agricultural machine to track operational status and availability.'
              : 'Equipment creation will be available once your agency is verified by an administrator.'}
          </p>
          {canManage && (
            <button
              type="button"
              onClick={goToAdd}
              className="inline-flex items-center gap-1.5 bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <Plus size={14} />
              <span>Add first machine</span>
            </button>
          )}
        </div>
      )
    }

    const operationalPercentage =
      summary.total > 0 ? Math.round((summary.operationalCount / summary.total) * 100) : 0

    const statusDistribution = [
      {
        label: 'Operational',
        count: summary.operationalCount,
        barColor: 'bg-emerald-600',
        textColor: 'text-emerald-700 dark:text-emerald-400',
      },
      {
        label: 'Maintenance',
        count: summary.maintenanceCount,
        barColor: 'bg-amber-500',
        textColor: 'text-amber-700 dark:text-amber-400',
      },
      {
        label: 'Out of Service',
        count: summary.outOfServiceCount,
        barColor: 'bg-red-500',
        textColor: 'text-red-700 dark:text-red-400',
      },
    ]

    return (
      <div className="space-y-4">
        {/* Technical condition summary */}
        <div className="rounded-xl border border-gray-200/90 dark:border-gray-700 bg-[#F6F7F2] dark:bg-[#19261E] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
              Operational status
            </span>
            <span className="font-display font-extrabold text-sm text-emerald-700 dark:text-emerald-400">
              {operationalPercentage}% operational
            </span>
          </div>

          {/* Horizontal status distribution bar */}
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
            {statusDistribution.map(({ label, count, barColor }) => (
              <div
                key={label}
                className={`${barColor} transition-all duration-300`}
                style={{
                  width: `${summary.total ? (count / summary.total) * 100 : 0}%`,
                }}
              />
            ))}
          </div>

          {/* Compact legend with counts */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            {statusDistribution.map(({ label, count, barColor, textColor }) => (
              <div key={label} className="inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${barColor} shrink-0`} />
                <span className="text-gray-600 dark:text-gray-300">{label}:</span>
                <span className={`font-bold ${textColor}`}>{count}</span>
              </div>
            ))}
          </div>
        </div>
{/* Equipment Requiring Intervention */}
        <div className="rounded-xl border border-gray-200/90 bg-[#F6F7F2] p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5">
              <AlertTriangle size={14} className="text-amber-600 dark:text-amber-400" />
              <span className="font-display font-bold text-xs text-gray-900">
                Needs Attention
              </span>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-gray-200/90 text-gray-700">
              {summary.needsAttentionTotal} machine{summary.needsAttentionTotal === 1 ? '' : 's'}
            </span>
          </div>

          {summary.needsAttentionItems.length === 0 ? (
            <div className="rounded-lg bg-white border border-gray-200/80 px-3 py-2.5 flex items-center gap-2 text-xs text-gray-700">
              <CheckCircle2 size={15} className="text-[#1B6B3A] dark:text-emerald-400 shrink-0" />
              <span>All machines are operational.</span>
            </div>
          ) : (
            <div className="space-y-2">
              {summary.needsAttentionItems.map((eq) => {
                const isOut = eq.status === 'OUT_OF_SERVICE'
                return (
                  <div
                    key={eq.id}
                    className="bg-white rounded-lg border border-gray-200/90 p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={getEquipmentImage(eq)}
                        alt={eq.name}
                        loading="lazy"
                        className="w-9 h-9 rounded-md object-cover bg-gray-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">
                          {eq.name}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                              isOut
                                ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {eq.status}
                          </span>
                          {eq.location && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400 truncate">
                              <MapPin size={10} className="shrink-0" />
                              <span className="truncate">{eq.location}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {canManage && (
                      <button
                        type="button"
                        onClick={() => goToEdit(eq.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B3A] dark:text-emerald-400 hover:bg-[#EDF7F0] px-2 py-1 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        <Edit size={12} />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

      </div>
    )
  }

  return (
    <section className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
      {/* ── HEADER ── */}
      <div className="px-5 py-4 sm:px-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EDF7F0] text-[#1B6B3A] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Tractor size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-gray-900">
                Fleet Summary
              </h2>
              <span className="text-[11px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 px-2 py-0.5 rounded-full font-medium">
                Agency #{validOwnerId}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Operational status, availability rate and maintenance alerts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            title="Refresh fleet summary"
            aria-label="Refresh fleet summary"
            className="p-2 rounded-xl border border-gray-200/90 bg-white hover:bg-gray-50 dark:hover:bg-[#19261E] text-gray-600 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={goToFleet}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200/90 bg-white hover:bg-gray-50 dark:hover:bg-[#19261E] text-gray-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>Manage fleet</span>
            <ArrowRight size={14} />
          </button>

          <button
            type="button"
            onClick={goToAdd}
            className="inline-flex items-center gap-1.5 bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors shadow-xs cursor-pointer"
          >
            <Plus size={14} />
            <span>Add equipment</span>
          </button>
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="p-5 sm:p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 size={28} className="animate-spin text-[#1B6B3A] dark:text-emerald-400" />
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-2.5">
              Loading fleet summary…
            </p>
          </div>
        ) : error ? (
          <div className="flex items-start gap-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 rounded-xl p-4 text-xs">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="font-bold text-sm">Failed to load fleet summary</div>
              <p className="mt-0.5">{error}</p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="font-semibold underline hover:text-red-900 dark:hover:text-red-100 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        ) : summary.total === 0 ? (
          <div className="text-center py-10 px-4 bg-[#F6F7F2] rounded-xl border border-gray-200/80">
            <div className="w-12 h-12 rounded-xl bg-[#EDF7F0] text-[#1B6B3A] dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
              <Tractor size={24} />
            </div>
            <h3 className="font-display font-bold text-base text-gray-900">
              No equipment registered yet
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto mt-1 mb-4">
              Add your first agricultural machine to start tracking availability, operational status, and rental readiness.
            </p>
            <button
              type="button"
              onClick={goToAdd}
              className="inline-flex items-center gap-1.5 bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <Plus size={15} />
              <span>Add first machine</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* ── TOP KPI STRIP ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
              {/* Total */}
              <div className="rounded-xl border border-gray-200/90 bg-[#F6F7F2] p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Total Fleet
                </div>
                <div className="font-display font-extrabold text-2xl text-gray-900 mt-1">
                  {summary.total}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  Registered machines
                </div>
              </div>

              {/* Availability Rate */}
              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-[#EDF7F0] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Availability Rate
                  </span>
                  <span className="text-xs font-bold text-[#1B6B3A] dark:text-emerald-400">
                    {summary.availableCount}/{summary.total}
                  </span>
                </div>
                <div className="font-display font-extrabold text-2xl text-[#1B6B3A] dark:text-emerald-400 mt-1">
                  {summary.availabilityRate}%
                </div>
                <div className="w-full h-1.5 rounded-full bg-emerald-200/80 dark:bg-emerald-950/70 mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1B6B3A] dark:bg-emerald-400 transition-all duration-300"
                    style={{ width: `${summary.availabilityRate}%` }}
                  />
                </div>
              </div>

              {/* OPERATIONAL */}
              <div className="rounded-xl border border-gray-200/90 bg-[#F6F7F2] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Operational
                  </span>
                  <CheckCircle2 size={15} className="text-[#1B6B3A] dark:text-emerald-400" />
                </div>
                <div className="font-display font-extrabold text-2xl text-gray-900 mt-1">
                  {summary.operationalCount}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  Status: OPERATIONAL
                </div>
              </div>

              {/* MAINTENANCE */}
              <div className="rounded-xl border border-gray-200/90 bg-[#F6F7F2] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Maintenance
                  </span>
                  <Wrench size={15} className="text-amber-600 dark:text-amber-400" />
                </div>
                <div className="font-display font-extrabold text-2xl text-amber-900 dark:text-amber-200 mt-1">
                  {summary.maintenanceCount}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  Status: MAINTENANCE
                </div>
              </div>

              {/* OUT_OF_SERVICE */}
              <div className="rounded-xl border border-gray-200/90 bg-[#F6F7F2] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-red-700 dark:text-red-300">
                    Out of Service
                  </span>
                  <AlertTriangle size={15} className="text-red-600 dark:text-red-400" />
                </div>
                <div className="font-display font-extrabold text-2xl text-red-700 dark:text-red-300 mt-1">
                  {summary.outOfServiceCount}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  Status: OUT_OF_SERVICE
                </div>
              </div>
            </div>

            {/* ── LOWER 2-COLUMN BREAKDOWN ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Category Distribution */}
              <div className="rounded-xl border border-gray-200/90 bg-[#F6F7F2] p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <Layers size={15} className="text-[#1B6B3A] dark:text-emerald-400" />
                    <h3 className="font-display font-bold text-sm text-gray-900">
                      Fleet by Category
                    </h3>
                  </div>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                    {summary.categoryBreakdown.length} categor{summary.categoryBreakdown.length === 1 ? 'y' : 'ies'}
                  </span>
                </div>

                <div className="space-y-3">
                  {summary.categoryBreakdown.map((item) => {
                    const label = CATEGORY_LABELS[item.category] || item.category

  return (
                      <div key={item.category}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-gray-800">{label}</span>
                          <span className="text-gray-600 dark:text-gray-400 font-medium">
                            {item.count} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-gray-200/80 dark:bg-[#1F2E25] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#1B6B3A] dark:bg-emerald-500 transition-all duration-300"
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Equipment Requiring Intervention */}
              <div className="rounded-xl border border-gray-200/90 bg-[#F6F7F2] p-4 sm:p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={15} className="text-amber-600 dark:text-amber-400" />
                      <h3 className="font-display font-bold text-sm text-gray-900">
                        Needs Attention
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-gray-200/90 text-gray-700">
                      {summary.needsAttentionTotal} machine{summary.needsAttentionTotal === 1 ? '' : 's'}
                    </span>
                  </div>

                  {summary.needsAttentionItems.length === 0 ? (
                    <div className="rounded-xl bg-white border border-gray-200/80 p-5 text-center">
                      <CheckCircle2 size={22} className="text-[#1B6B3A] dark:text-emerald-400 mx-auto mb-2" />
                      <div className="text-xs font-semibold text-gray-800">
                        All machines are operational
                      </div>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        No equipment is currently flagged as MAINTENANCE or OUT_OF_SERVICE.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {summary.needsAttentionItems.map((eq) => {
                        const isOut = eq.status === 'OUT_OF_SERVICE'

  return (
                          <div
                            key={eq.id}
                            className="bg-white rounded-xl border border-gray-200/90 p-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={getEquipmentImage(eq)}
                                alt={eq.name}
                                loading="lazy"
                                className="w-11 h-11 rounded-lg object-cover bg-gray-100 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-gray-900 truncate">
                                  {eq.name}
                                </div>
                                <div className="flex items-center gap-2 flex-wrap mt-1">
                                  <span
                                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                      isOut
                                        ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                                        : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                    }`}
                                  >
                                    {eq.status}
                                  </span>
                                  {eq.location && (
                                    <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400 truncate">
                                      <MapPin size={10} className="shrink-0" />
                                      <span className="truncate">{eq.location}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => goToEdit(eq.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B3A] dark:text-emerald-400 hover:bg-[#EDF7F0] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                            >
                              <Edit size={13} />
                              <span>Edit</span>
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {summary.needsAttentionTotal > summary.needsAttentionItems.length && (
                  <button
                    type="button"
                    onClick={goToFleet}
                    className="mt-3 text-xs font-semibold text-[#1B6B3A] dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer self-start"
                  >
                    <span>
                      View all {summary.needsAttentionTotal} machines needing attention
                    </span>
                    <ArrowRight size={12} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
