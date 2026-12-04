import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Tractor,
  Plus,
  Calendar,
  CreditCard,
  ArrowRight,
  Building2,
  SlidersHorizontal,
  ShieldAlert,
} from 'lucide-react';
import Layout from '../components/Layout';
import DashboardSlot from '../components/DashboardSlot';
import FleetSummaryWidget from '../components/equipment/FleetSummaryWidget';
import {
  parsePositiveSafeInteger,
  fetchAllAgencyEquipments,
  computeFleetSummary,
} from '../components/equipment/fleetSummaryUtils';
import { useAuth } from '../context/AuthContext';
import { normalizeRole } from '../utils/roleRoutes';
import { getAgencyProfile } from '../api/userApi';
import { equipmentApi } from '../api/equipmentApi';
import { reservationApi } from '../api/reservationApi';

export default function AgencyDashboardPage() {
  const { currentUser, syncCurrentUser } = useAuth();
  const validOwnerId = parsePositiveSafeInteger(currentUser?.id);
  const role = normalizeRole(currentUser?.role);

  const [fleetStats, setFleetStats] = useState({ total: 0, available: 0, unavailable: 0 });
  const [fleetSummary, setFleetSummary] = useState(null);
  const [equipmentReloadTick, setEquipmentReloadTick] = useState(0);
  const [ownerBookings, setOwnerBookings] = useState([]);
  const [agencyProfile, setAgencyProfile] = useState(null);
  const [servicesUnavailable, setServicesUnavailable] = useState({ equipment: false, reservation: false });
  const [loading, setLoading] = useState(Boolean(validOwnerId));

  const reloadEquipmentSummary = useCallback(() => {
    setEquipmentReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!validOwnerId) {
      return undefined;
    }
    let cancelled = false;

    syncCurrentUser?.();

    Promise.allSettled([
      fetchAllAgencyEquipments(equipmentApi.getEquipments, validOwnerId),
      reservationApi.getReservationsByOwner(validOwnerId),
      getAgencyProfile(validOwnerId),
    ])
      .then(([equipRes, bookingsRes, profileRes]) => {
        if (cancelled) return;

        const equipOk = equipRes.status === 'fulfilled' && Array.isArray(equipRes.value);
        if (equipOk) {
          const summary = computeFleetSummary(equipRes.value);
          setFleetSummary(summary);
          setFleetStats({
            total: summary.total,
            available: summary.availableCount,
            unavailable: summary.total - summary.availableCount,
          });
        } else {
          setFleetSummary(null);
          setFleetStats({ total: null, available: null, unavailable: null });
        }

        const bookingOk =
          bookingsRes.status === 'fulfilled' && Array.isArray(bookingsRes.value?.data);
        if (bookingOk) {
          setOwnerBookings(bookingsRes.value.data);
        } else {
          setOwnerBookings([]);
        }
        setServicesUnavailable({ equipment: !equipOk, reservation: !bookingOk });

        if (profileRes.status === 'fulfilled') {
          setAgencyProfile(profileRes.value?.data ?? profileRes.value ?? null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [validOwnerId, equipmentReloadTick, syncCurrentUser]);

  const pendingRequestsCount = ownerBookings.filter((b) => b.status === 'PENDING').length;

  const agencyName =
    agencyProfile?.companyName ||
    [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ') ||
    currentUser?.username ||
    'Agency';

  const liveVerificationStatus =
    agencyProfile?.verificationStatus ?? currentUser?.agencyVerificationStatus ?? 'PENDING';
  const canManageEquipment = role === 'ADMIN' || liveVerificationStatus === 'VERIFIED';

  const verificationLabel =
    liveVerificationStatus === 'VERIFIED'
      ? 'Verified agency'
      : liveVerificationStatus === 'SUSPENDED'
        ? 'Suspended agency'
        : 'Pending verification';

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
        {/* Clean Operations Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                {agencyName}
              </h1>
              {verificationLabel && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                    liveVerificationStatus === 'VERIFIED'
                      ? 'bg-emerald-500/10 text-[#1B6B3A] dark:text-emerald-400 border-emerald-500/25'
                      : liveVerificationStatus === 'SUSPENDED'
                        ? 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25'
                        : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                  }`}
                >
                  {verificationLabel}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Monitor your equipment fleet, handle incoming rental requests, and track payouts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/equipments/manage"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Manage fleet
            </Link>
            {canManageEquipment && (
              <Link
                to="/agency/equipments/new"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add equipment
              </Link>
            )}
          </div>
        </header>

        {!canManageEquipment && (
          <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 p-4 text-amber-900 dark:text-amber-200 flex items-start gap-3 text-xs sm:text-sm">
            <ShieldAlert className="w-5 h-5 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
            <div>
              <p className="font-bold">
                {liveVerificationStatus === 'SUSPENDED'
                  ? 'Agency account suspended'
                  : 'Agency pending administrator approval'}
              </p>
              <p className="mt-0.5 text-amber-800 dark:text-amber-200/90">
                {liveVerificationStatus === 'SUSPENDED'
                  ? 'Your agency account is currently suspended. Adding, editing, deleting, or changing equipment availability is disabled.'
                  : 'Your agency profile is awaiting administrator verification. Adding, editing, deleting, and availability changes will be enabled once approved.'}
              </p>
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Listed machines
            </p>
            <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
              {loading || fleetStats.total === null ? '—' : fleetStats.total}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {servicesUnavailable.equipment ? 'Equipment service offline' : 'Total fleet in catalog'}
            </p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Available now
            </p>
            <p className="font-display text-2xl font-extrabold text-[#1B6A2E] dark:text-emerald-400 mt-1">
              {loading || fleetStats.available === null ? '—' : fleetStats.available}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Ready for booking</p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Unavailable
            </p>
            <p className="font-display text-2xl font-extrabold text-amber-700 dark:text-amber-400 mt-1">
              {loading || fleetStats.unavailable === null ? '—' : fleetStats.unavailable}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Maintenance or paused</p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Pending bookings
            </p>
            <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
              {loading || servicesUnavailable.reservation ? '—' : pendingRequestsCount}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {servicesUnavailable.reservation
                ? 'Reservation service offline'
                : 'Awaiting agency confirmation'}
            </p>
          </div>
        </div>

        {/* Team Integration Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* [INTEGRATION SLOT: Equipment Fleet Management] */}
          <DashboardSlot
            title="Fleet health & maintenance"
            subtitle="Monitor equipment condition and maintenance alerts"
            moduleTag="Equipment module"
            icon={Tractor}
            action={
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/equipments/manage"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] dark:text-emerald-400 hover:underline"
              >
                Open fleet <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          }
          >
            <FleetSummaryWidget
              ownerId={validOwnerId}
              compact
              canManage={canManageEquipment}
              preloadedSummary={fleetSummary}
              externalLoading={loading}
              externalError={
                servicesUnavailable.equipment ? 'Equipment service currently unreachable.' : null
              }
              onRefresh={reloadEquipmentSummary}
            />
          </DashboardSlot>

          {/* [INTEGRATION SLOT: Owner Bookings] */}
          <DashboardSlot
            title="Booking requests"
            subtitle="Latest reservations placed on your agency machines"
            moduleTag="Reservations module"
            icon={Calendar}
            action={
              <Link
                to="/equipments/manage"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] hover:underline"
              >
                Manage requests <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            {loading ? (
              <div className="space-y-2.5">
                <div className="h-12 bg-gray-100 rounded-xl animate-pulse" />
                <div className="h-12 bg-gray-100 rounded-xl animate-pulse" />
              </div>
            ) : ownerBookings.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] p-5 text-center">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-200">No owner bookings yet</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Incoming farmer booking requests will appear here as soon as rentals are created.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-white/10">
                {ownerBookings.slice(0, 4).map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                        Booking #{b.id} · Equipment #{b.equipmentId}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        User #{b.userId} · {b.startDate ? String(b.startDate).slice(0, 10) : '—'}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-[#1B6A2E] dark:text-emerald-400">
                      {b.status || 'PENDING'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </DashboardSlot>

          {/* [INTEGRATION SLOT: Agency Payments & Revenue] */}
          <DashboardSlot
            title="Agency revenue & payouts"
            subtitle="Monthly earnings, occupancy rates, and payout breakdown"
            moduleTag="Payments module"
            icon={CreditCard}
            className="lg:col-span-2"
          >
            <div className="rounded-lg border border-dashed border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] p-5">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Reserved integration zone for agency revenue statistics
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Team members can integrate payout history, revenue charts, and utilization metrics here without modifying other agency routes.
              </p>
            </div>
          </DashboardSlot>
        </div>
      </div>
    </Layout>
  );
}
