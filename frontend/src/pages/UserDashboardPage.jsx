import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CreditCard,
  Tractor,
  User,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import Layout from '../components/Layout';
import DashboardSlot from '../components/DashboardSlot';
import { useAuth } from '../context/AuthContext';
import { reservationApi } from '../api/reservationApi';

export default function UserDashboardPage() {
  const { currentUser } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  useEffect(() => {
    if (!currentUser?.id) {
      setLoadingBookings(false);
      return;
    }
    let cancelled = false;
    reservationApi
      .getReservationsByUser(currentUser.id)
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setBookings(list);
      })
      .catch(() => {
        if (!cancelled) setBookings([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingBookings(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  const activeBookingsCount = bookings.filter(
    (b) => b.status === 'PENDING' || b.status === 'CONFIRMED'
  ).length;
  const completedBookingsCount = bookings.filter((b) => b.status === 'COMPLETED').length;

  const displayName =
    [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ') ||
    currentUser?.username ||
    'Member';

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Hero Banner */}
        <section className="bg-[#1B6A2E] rounded-[20px] p-6 sm:p-8 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold uppercase tracking-wide mb-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>Member Space</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {displayName}
            </h1>
            <p className="text-sm text-white/85 mt-1 max-w-2xl">
              Manage your agricultural machinery rentals, track your bookings and payments, or browse new equipment nearby.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-[#1B6A2E] hover:bg-green-50 transition-colors shadow-xs"
            >
              <Tractor className="w-4 h-4" />
              Browse equipment
            </Link>
            <Link
              to="/my-reservations"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#E5A93C] text-gray-900 hover:bg-[#d89b2d] transition-colors shadow-xs"
            >
              <Calendar className="w-4 h-4" />
              My bookings
            </Link>
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/60 text-white hover:bg-white/10 transition-colors"
            >
              <User className="w-4 h-4" />
              My profile
            </Link>
          </div>
        </section>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Total bookings
            </p>
            <p className="font-display text-2xl font-extrabold text-gray-900 mt-1">
              {loadingBookings ? '—' : bookings.length}
            </p>
            <p className="text-xs text-gray-500 mt-1">All rental requests on your account</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Active / Upcoming
            </p>
            <p className="font-display text-2xl font-extrabold text-[#1B6A2E] mt-1">
              {loadingBookings ? '—' : activeBookingsCount}
            </p>
            <p className="text-xs text-gray-500 mt-1">Pending or confirmed rentals</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Completed rentals
            </p>
            <p className="font-display text-2xl font-extrabold text-gray-900 mt-1">
              {loadingBookings ? '—' : completedBookingsCount}
            </p>
            <p className="text-xs text-gray-500 mt-1">Finished field operations</p>
          </div>
        </div>

        {/* Team Integration Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* [INTEGRATION SLOT: Reservations Module] */}
          <DashboardSlot
            title="Recent bookings"
            subtitle="Overview of your latest rental reservations"
            moduleTag="Reservations module"
            icon={Calendar}
            action={
              <Link
                to="/my-reservations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] hover:underline"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            {loadingBookings ? (
              <div className="space-y-2.5">
                <div className="h-12 bg-gray-100 rounded-xl animate-pulse" />
                <div className="h-12 bg-gray-100 rounded-xl animate-pulse" />
              </div>
            ) : bookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-[#F7F5EF]/60 p-5 text-center">
                <Clock className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-700">No reservations yet</p>
                <p className="text-xs text-gray-500 mt-1">
                  Explore nearby tractors and machinery to book your first rental.
                </p>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 rounded-xl bg-[#1B6A2E] text-white text-xs font-semibold hover:bg-[#15572F]"
                >
                  Explore catalog
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {bookings.slice(0, 4).map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        Reservation #{b.id} · Equipment #{b.equipmentId}
                      </p>
                      <p className="text-xs text-gray-500">
                        {b.startDate ? String(b.startDate).slice(0, 10) : '—'} →{' '}
                        {b.endDate ? String(b.endDate).slice(0, 10) : '—'}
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

          {/* [INTEGRATION SLOT: Payments Module] */}
          <DashboardSlot
            title="Payments & receipts"
            subtitle="Track your transactions and download receipts"
            moduleTag="Payments module"
            icon={CreditCard}
            action={
              <Link
                to="/my-payments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] hover:underline"
              >
                Open payments <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <div className="rounded-xl border border-dashed border-gray-200 bg-[#F7F5EF]/60 p-5 space-y-3">
              <p className="text-sm font-medium text-gray-800">
                Ready for payment summary widgets
              </p>
              <p className="text-xs text-gray-500">
                This slot is reserved for payment history charts, pending invoices, and quick receipt downloads.
              </p>
              <Link
                to="/my-payments"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#1B6A2E] text-[#1B6A2E] hover:bg-[#EDF7F0] text-xs font-semibold transition-colors"
              >
                Go to My payments
              </Link>
            </div>
          </DashboardSlot>

          {/* [INTEGRATION SLOT: Equipment Discovery & Recommendations] */}
          <DashboardSlot
            title="Recommended machinery"
            subtitle="Quick access to agricultural equipment available near your farm"
            moduleTag="Equipment module"
            icon={Sparkles}
            className="lg:col-span-2"
            action={
              <Link
                to="/explore"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] hover:underline"
              >
                Explore all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <div className="rounded-xl border border-dashed border-gray-200 bg-[#F7F5EF]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-gray-800">
                  Equipment recommendations &amp; saved favorites slot
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Team members can render favorite tractors, seasonal suggestions, or availability alerts here.
                </p>
              </div>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B6A2E] text-white text-xs font-semibold hover:bg-[#15572F] shrink-0"
              >
                <Tractor className="w-4 h-4" />
                Browse machines
              </Link>
            </div>
          </DashboardSlot>
        </div>
      </div>
    </Layout>
  );
}
