import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CreditCard,
  Tractor,
  User,
  ArrowRight,
  Clock,
  Receipt,
  MapPin,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { reservationApi } from '../api/reservationApi';
import { equipmentApi } from '../api/equipmentApi';
import { paymentApi } from '../api/paymentApi';
import { getEquipmentImage, SHOWCASE_EQUIPMENTS } from '../data/equipmentAssets';
import { isEquipmentApproved, isEquipmentBooked } from '../utils/equipmentApprovals';

const STATUS_BADGE = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50',
  CONFIRMED: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/50',
  COMPLETED: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-white/10 dark:text-gray-300 dark:border-white/10',
};

export default function UserDashboardPage() {
  const { currentUser } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const [equipmentMap, setEquipmentMap] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const bookingsPromise = currentUser?.id
      ? reservationApi.getReservationsByUser(currentUser.id).catch(() => ({ data: [] }))
      : Promise.resolve({ data: [] });

    const equipmentsPromise = equipmentApi
      .getEquipments({ size: 50 })
      .catch(() => ({ data: [] }));

    Promise.all([bookingsPromise, equipmentsPromise])
      .then(async ([resData, eqData]) => {
        if (cancelled) return;

        const bookingList = Array.isArray(resData?.data)
          ? resData.data
          : resData?.data?.content ?? [];
        setBookings(bookingList);

        const eqList = Array.isArray(eqData?.data)
          ? eqData.data
          : eqData?.data?.content ?? [];
        const finalEqList = eqList.length > 0 ? eqList : SHOWCASE_EQUIPMENTS;
        setEquipments(finalEqList);
        setEquipmentMap(Object.fromEntries(finalEqList.map((e) => [e.id, e])));

        // Load all payments for user directly, plus any confirmed/completed bookings
        if (currentUser?.id) {
          let userPayments = [];
          try {
            const pRes = await paymentApi.getPaymentsByUser(currentUser.id);
            userPayments = Array.isArray(pRes?.data)
              ? pRes.data
              : pRes?.data?.content ?? [];
          } catch {
            // fallback to per-reservation lookup
            const targets = bookingList.filter(
              (b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED'
            );
            const paymentResults = await Promise.allSettled(
              targets.slice(0, 12).map((b) => paymentApi.getPaymentsByReservation(b.id))
            );
            paymentResults.forEach((pr) => {
              if (pr.status === 'fulfilled') {
                const pList = Array.isArray(pr.value?.data)
                  ? pr.value.data
                  : pr.value?.data?.content ?? [];
                userPayments.push(...pList);
              }
            });
          }
          if (cancelled) return;
          const bookingById = Object.fromEntries(bookingList.map((b) => [String(b.id), b]));
          const enrichedPayments = userPayments.map((p) => ({
            ...p,
            reservation: bookingById[String(p.reservationId)] || null,
          }));
          setPayments(enrichedPayments);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  const activeBookingsCount = bookings.filter(
    (b) => b.status === 'PENDING' || b.status === 'CONFIRMED'
  ).length;
  const completedBookingsCount = bookings.filter((b) => b.status === 'COMPLETED').length;
  const paidReservationIds = new Set(
    payments.filter((p) => p.status === 'SUCCESS').map((p) => String(p.reservationId))
  );
  const paymentsTotal = payments
    .filter((p) => p.status === 'SUCCESS')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const unrecordedCompletedTotal = bookings
    .filter(
      (b) =>
        (b.status === 'CONFIRMED' || b.status === 'COMPLETED') &&
        !paidReservationIds.has(String(b.id))
    )
    .reduce((sum, b) => sum + Number(b.totalPrice || 0), 0);
  const totalSpent = Number((paymentsTotal + unrecordedCompletedTotal).toFixed(2));

  const confirmedEquipmentIds = new Set(
    bookings
      .filter((b) => b.status === 'CONFIRMED')
      .map((b) => String(b.equipmentId))
  );

  const availableEquipments = equipments.filter(
    (eq) =>
      isEquipmentApproved(eq.id) &&
      eq.isAvailable !== false &&
      !isEquipmentBooked(eq.id) &&
      !confirmedEquipmentIds.has(String(eq.id))
  );

  const displayName =
    [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ') ||
    currentUser?.username ||
    'Farmer';

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Clean Header Bar */}
        <section className="bg-white dark:bg-[#111A15] border border-gray-200 dark:border-white/10 rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Welcome back, {displayName}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Manage your equipment bookings, payments, and upcoming field rentals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-[#1B6B3A] hover:bg-[#15572F] text-white transition-colors"
            >
              <Tractor className="w-4 h-4" />
              Browse equipment
            </Link>
            <Link
              to="/my-reservations"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold border border-gray-300 dark:border-white/15 bg-white dark:bg-white/[0.04] text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/[0.08] transition-colors"
            >
              <Calendar className="w-4 h-4" />
              My bookings
            </Link>
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold border border-gray-300 dark:border-white/15 bg-white dark:bg-white/[0.04] text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/[0.08] transition-colors"
            >
              <User className="w-4 h-4" />
              Profile
            </Link>
          </div>
        </section>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#111A15] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total bookings
            </p>
            <p className="font-display text-2xl font-bold text-gray-900 dark:text-white mt-1.5">
              {loading ? '—' : bookings.length}
            </p>
            <p className="text-xs text-gray-400 mt-1">All rental requests</p>
          </div>

          <div className="bg-white dark:bg-[#111A15] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Active / Upcoming
            </p>
            <p className="font-display text-2xl font-bold text-[#1B6B3A] dark:text-emerald-400 mt-1.5">
              {loading ? '—' : activeBookingsCount}
            </p>
            <p className="text-xs text-gray-400 mt-1">Pending or confirmed</p>
          </div>

          <div className="bg-white dark:bg-[#111A15] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Completed rentals
            </p>
            <p className="font-display text-2xl font-bold text-gray-900 dark:text-white mt-1.5">
              {loading ? '—' : completedBookingsCount}
            </p>
            <p className="text-xs text-gray-400 mt-1">Finished field operations</p>
          </div>

          <div className="bg-white dark:bg-[#111A15] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total spent
            </p>
            <p className="font-display text-2xl font-bold text-gray-900 dark:text-white mt-1.5">
              {loading ? '—' : `${totalSpent.toLocaleString()} DH`}
            </p>
            <p className="text-xs text-gray-400 mt-1">Confirmed payments</p>
          </div>
        </div>

        {/* Two-column Bookings & Payments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Bookings */}
          <div className="bg-white dark:bg-[#111A15] rounded-lg border border-gray-200 dark:border-white/10 p-5 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#1B6B3A] dark:text-emerald-400" />
                <div>
                  <h2 className="font-display text-sm font-bold text-gray-900 dark:text-white">
                    Recent bookings
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Your latest machinery reservations
                  </p>
                </div>
              </div>
              <Link
                to="/my-reservations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B3A] dark:text-emerald-400 hover:underline"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="pt-4 flex-1">
              {loading ? (
                <div className="space-y-2.5">
                  <div className="h-12 bg-gray-100 dark:bg-white/5 rounded-md animate-pulse" />
                  <div className="h-12 bg-gray-100 dark:bg-white/5 rounded-md animate-pulse" />
                </div>
              ) : bookings.length === 0 ? (
                <div className="rounded-md border border-dashed border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.02] p-6 text-center">
                  <Clock className="w-5 h-5 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    No reservations yet
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Browse available tractors and machinery to book your first rental.
                  </p>
                  <Link
                    to="/explore"
                    className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 rounded-md bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold transition-colors"
                  >
                    Explore catalog
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-white/10">
                  {bookings.slice(0, 4).map((b) => {
                    const eq = equipmentMap[b.equipmentId];
                    return (
                      <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                            {eq?.name || `Machine #${b.equipmentId}`}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {b.startDate ? String(b.startDate).slice(0, 10) : '—'} →{' '}
                            {b.endDate ? String(b.endDate).slice(0, 10) : '—'}
                            {b.totalPrice != null ? ` · ${b.totalPrice} DH` : ''}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold shrink-0 ${
                            STATUS_BADGE[b.status] || STATUS_BADGE.PENDING
                          }`}
                        >
                          {b.status || 'PENDING'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Payments & Receipts */}
          <div className="bg-white dark:bg-[#111A15] rounded-lg border border-gray-200 dark:border-white/10 p-5 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-4 h-4 text-[#1B6B3A] dark:text-emerald-400" />
                <div>
                  <h2 className="font-display text-sm font-bold text-gray-900 dark:text-white">
                    Payments &amp; receipts
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Recent transactions and downloadable receipts
                  </p>
                </div>
              </div>
              <Link
                to="/my-payments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B3A] dark:text-emerald-400 hover:underline"
              >
                Open payments <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="pt-4 flex-1">
              {loading ? (
                <div className="space-y-2.5">
                  <div className="h-12 bg-gray-100 dark:bg-white/5 rounded-md animate-pulse" />
                  <div className="h-12 bg-gray-100 dark:bg-white/5 rounded-md animate-pulse" />
                </div>
              ) : payments.length === 0 ? (
                <div className="rounded-md border border-dashed border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.02] p-6 text-center">
                  <Receipt className="w-5 h-5 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    No payments recorded yet
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Receipts for your confirmed bookings will appear here automatically.
                  </p>
                  <Link
                    to="/my-payments"
                    className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 rounded-md border border-gray-300 dark:border-white/15 text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5 text-xs font-semibold transition-colors"
                  >
                    Go to My payments
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-white/10">
                  {payments.slice(0, 4).map((p) => {
                    const eq = p.reservation ? equipmentMap[p.reservation.equipmentId] : null;
                    return (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                            {eq?.name || `Payment #${p.id}`} · {Number(p.amount || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                            {p.paymentMethod || 'CARD'} · {p.status || 'SUCCESS'} · {p.transactionId || `Reservation #${p.reservationId}`}
                          </p>
                        </div>
                        <Link
                          to={`/payments/${p.id}`}
                          className="px-3 py-1 rounded-md border border-gray-300 dark:border-white/15 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 shrink-0"
                        >
                          Receipt
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Available Machinery Grid */}
        <section className="bg-white dark:bg-[#111A15] rounded-lg border border-gray-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <Tractor className="w-4 h-4 text-[#1B6B3A] dark:text-emerald-400" />
              <div>
                <h2 className="font-display text-sm font-bold text-gray-900 dark:text-white">
                  Available machinery
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Ready to reserve for your upcoming field work
                </p>
              </div>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B3A] dark:text-emerald-400 hover:underline"
            >
              Explore all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {availableEquipments.length === 0 ? (
            <div className="pt-6 pb-2 text-center text-xs text-gray-500 dark:text-gray-400">
              No available machines right now. Check back soon or browse Explore.
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
            {availableEquipments.slice(0, 3).map((eq) => (
              <Link
                key={eq.id}
                to={`/equipments/${eq.id}`}
                className="group rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/[0.02] hover:border-[#1B6B3A] dark:hover:border-emerald-500/60 overflow-hidden transition-colors flex flex-col"
              >
                <div className="h-36 bg-gray-200 dark:bg-white/5 overflow-hidden">
                  <img
                    src={getEquipmentImage(eq)}
                    alt={eq.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                      {eq.name}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin size={11} />
                      {eq.location || eq.category}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-[#1B6B3A] dark:text-emerald-400">
                      {eq.pricePerDay} DH
                    </div>
                    <div className="text-[10px] text-gray-400">/ day</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
