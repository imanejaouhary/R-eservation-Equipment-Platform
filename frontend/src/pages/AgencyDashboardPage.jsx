import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Tractor,
  Plus,
  Calendar,
  CreditCard,
  User,
  ArrowRight,
  Building2,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import Layout from '../components/Layout';
import DashboardSlot from '../components/DashboardSlot';
import { useAuth } from '../context/AuthContext';
import { getAgencyProfile } from '../api/userApi';
import { equipmentApi } from '../api/equipmentApi';
import { reservationApi } from '../api/reservationApi';

export default function AgencyDashboardPage() {
  const { currentUser } = useAuth();
  const [fleetStats, setFleetStats] = useState({ total: 0, available: 0, unavailable: 0 });
  const [ownerBookings, setOwnerBookings] = useState([]);
  const [agencyProfile, setAgencyProfile] = useState(null);
  const [servicesUnavailable, setServicesUnavailable] = useState({ equipment: false, reservation: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser?.id) {
      setLoading(false);
      return;
    }
    let cancelled = false;

    Promise.allSettled([
      equipmentApi.getEquipments({ ownerId: currentUser.id, size: 1 }),
      equipmentApi.getEquipments({ ownerId: currentUser.id, isAvailable: true, size: 1 }),
      equipmentApi.getEquipments({ ownerId: currentUser.id, isAvailable: false, size: 1 }),
      reservationApi.getReservationsByOwner(currentUser.id),
      getAgencyProfile(currentUser.id),
    ])
      .then(([totalRes, availRes, unavailRes, bookingsRes, profileRes]) => {
        if (cancelled) return;
        const readCount = (res) =>
          res.status === 'fulfilled'
            ? res.value?.data?.totalElements ??
              (Array.isArray(res.value?.data) ? res.value.data.length : 0)
            : null;

        const equipOk =
          totalRes.status === 'fulfilled' &&
          availRes.status === 'fulfilled' &&
          unavailRes.status === 'fulfilled';

        setFleetStats({
          total: equipOk ? readCount(totalRes) : null,
          available: equipOk ? readCount(availRes) : null,
          unavailable: equipOk ? readCount(unavailRes) : null,
        });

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
  }, [currentUser?.id]);

  const pendingRequestsCount = ownerBookings.filter((b) => b.status === 'PENDING').length;

  const agencyName =
    agencyProfile?.companyName ||
    [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ') ||
    currentUser?.username ||
    'Agency';

  const verificationLabel =
    agencyProfile?.verificationStatus === 'VERIFIED'
      ? 'Verified agency'
      : agencyProfile?.verificationStatus === 'SUSPENDED'
        ? 'Suspended agency'
        : agencyProfile?.verificationStatus === 'PENDING'
          ? 'Pending verification'
          : null;

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Hero Banner */}
        <section className="bg-[#1B6A2E] rounded-[20px] p-6 sm:p-8 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5A93C] text-gray-900 text-xs font-bold uppercase tracking-wide">
                <Building2 className="w-3.5 h-3.5" />
                <span>Agency Space</span>
              </div>
              {verificationLabel && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold">
                  {verificationLabel}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              {agencyName} · Operations Dashboard
            </h1>
            <p className="text-sm text-white/85 mt-1 max-w-2xl">
              Monitor your equipment fleet, handle incoming rental requests, and follow your agency payouts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/agency/equipments/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#E5A93C] text-gray-900 hover:bg-[#d89b2d] transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Add equipment
            </Link>
            <Link
              to="/equipments/manage"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-[#1B6A2E] hover:bg-green-50 transition-colors shadow-xs"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Manage fleet
            </Link>
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/60 text-white hover:bg-white/10 transition-colors"
            >
              <User className="w-4 h-4" />
              Profile
            </Link>
          </div>
        </section>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Listed machines
            </p>
            <p className="font-display text-2xl font-extrabold text-gray-900 mt-1">
              {loading || fleetStats.total === null ? '—' : fleetStats.total}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {servicesUnavailable.equipment ? 'Equipment service offline' : 'Total fleet in catalog'}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Available now
            </p>
            <p className="font-display text-2xl font-extrabold text-[#1B6A2E] mt-1">
              {loading || fleetStats.available === null ? '—' : fleetStats.available}
            </p>
            <p className="text-xs text-gray-500 mt-1">Ready for booking</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Unavailable
            </p>
            <p className="font-display text-2xl font-extrabold text-amber-700 mt-1">
              {loading || fleetStats.unavailable === null ? '—' : fleetStats.unavailable}
            </p>
            <p className="text-xs text-gray-500 mt-1">Maintenance or paused</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Pending bookings
            </p>
            <p className="font-display text-2xl font-extrabold text-gray-900 mt-1">
              {loading || servicesUnavailable.reservation ? '—' : pendingRequestsCount}
            </p>
            <p className="text-xs text-gray-500 mt-1">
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
            title="Equipment fleet"
            subtitle="Create, update, and toggle availability for your machinery"
            moduleTag="Equipment module"
            icon={Tractor}
            action={
              <Link
                to="/equipments/manage"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] hover:underline"
              >
                Open fleet <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <div className="rounded-xl border border-dashed border-gray-200 bg-[#F7F5EF]/60 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <CheckCircle2 className="w-4 h-4 text-[#1B6A2E]" />
                <span>
                  {loading
                    ? 'Loading fleet summary...'
                    : servicesUnavailable.equipment
                      ? 'Equipment service currently unreachable.'
                      : `${fleetStats.total} machine(s) linked to your agency (#${currentUser?.id ?? '—'})`}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Use the equipment manager to add new machines, adjust pricing, or update availability.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/equipments/manage"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B6A2E] text-white text-xs font-semibold hover:bg-[#15572F]"
                >
                  Manage my equipments
                </Link>
                <Link
                  to="/agency/equipments/new"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#1B6A2E] text-[#1B6A2E] hover:bg-[#EDF7F0] text-xs font-semibold"
                >
                  + New equipment
                </Link>
              </div>
            </div>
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
              <div className="rounded-xl border border-dashed border-gray-200 bg-[#F7F5EF]/60 p-5 text-center">
                <p className="text-sm font-medium text-gray-700">No owner bookings yet</p>
                <p className="text-xs text-gray-500 mt-1">
                  Incoming farmer booking requests will appear here as soon as rentals are created.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {ownerBookings.slice(0, 4).map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        Booking #{b.id} · Equipment #{b.equipmentId}
                      </p>
                      <p className="text-xs text-gray-500">
                        User #{b.userId} · {b.startDate ? String(b.startDate).slice(0, 10) : '—'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#EDF7F0] text-[#1B6A2E]">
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
            <div className="rounded-xl border border-dashed border-gray-200 bg-[#F7F5EF]/60 p-5">
              <p className="text-sm font-medium text-gray-800">
                Reserved integration zone for agency revenue statistics
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Team members can integrate payout history, revenue charts, and utilization metrics here without modifying other agency routes.
              </p>
            </div>
          </DashboardSlot>
        </div>
      </div>
    </Layout>
  );
}
