import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  MessageSquareWarning,
  Calendar,
  CreditCard,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  Building2,
  Tractor,
} from 'lucide-react';
import Layout from '../components/Layout';
import DashboardSlot from '../components/DashboardSlot';
import { getAllUsers, verifyAdminSession } from '../api/userApi';
import { equipmentApi } from '../api/equipmentApi';
import { reservationApi } from '../api/reservationApi';
import { paymentApi } from '../api/paymentApi';
import { CATEGORY_LABELS } from '../data/equipmentAssets';
import { getEquipmentApprovalsMap, isEquipmentBooked } from '../utils/equipmentApprovals';
import { getStoredReclamations } from './AdminReclamationsPage';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes';

const DONUT_COLORS = ['#16532D', '#10B981', '#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899'];

function DonutChart({ items, centerLabel, centerValue }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative w-32 h-32 shrink-0">
        <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-gray-100 dark:text-white/10"
          />
          {total > 0 &&
            items.map((item, idx) => {
              const fraction = item.value / total;
              const dash = fraction * circumference;
              const offset = -cumulative * circumference;
              cumulative += fraction;
              if (item.value <= 0) return null;
              return (
                <circle
                  key={item.label}
                  cx="55"
                  cy="55"
                  r={radius}
                  fill="none"
                  stroke={item.color || DONUT_COLORS[idx % DONUT_COLORS.length]}
                  strokeWidth="12"
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-lg font-extrabold text-gray-900 dark:text-white leading-none">
            {centerValue}
          </span>
          <span className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
            {centerLabel}
          </span>
        </div>
      </div>

      <ul className="flex-1 w-full space-y-2 text-xs">
        {items.map((item, idx) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <li key={item.label} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: item.color || DONUT_COLORS[idx % DONUT_COLORS.length] }}
                />
                <span className="text-gray-700 dark:text-gray-300 truncate">{item.label}</span>
              </div>
              <span className="font-semibold text-gray-900 dark:text-white tabular-nums shrink-0">
                {item.value} <span className="text-gray-400 font-normal">({pct}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [agencyBookingsMap, setAgencyBookingsMap] = useState({});
  const [reclamations, setReclamations] = useState(getStoredReclamations);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminOverview = async () => {
    setLoading(true);
    setError('');
    setReclamations(getStoredReclamations());
    try {
      await verifyAdminSession();
      const [usersRes, eqRes, payRes] = await Promise.allSettled([
        getAllUsers(),
        equipmentApi.getEquipments({ size: 200 }),
        paymentApi.getAllPayments(),
      ]);

      let userList = [];
      if (usersRes.status === 'fulfilled') {
        userList = Array.isArray(usersRes.value?.data)
          ? usersRes.value.data
          : Array.isArray(usersRes.value)
            ? usersRes.value
            : [];
        setUsers(userList);
      } else {
        setError(
          usersRes.reason?.response?.data?.message || 'Unable to load users overview.'
        );
      }

      if (eqRes.status === 'fulfilled') {
        const rawEq = Array.isArray(eqRes.value?.data)
          ? eqRes.value.data
          : eqRes.value?.data?.content ?? [];
        setEquipments(rawEq);
      } else {
        setEquipments([]);
      }

      if (payRes.status === 'fulfilled') {
        const rawPay = Array.isArray(payRes.value?.data)
          ? payRes.value.data
          : payRes.value?.data?.content ?? [];
        setPayments(rawPay);
      } else {
        setPayments([]);
      }

      // Fetch reservations per agency in parallel
      const agencies = userList.filter((u) => u.role === 'AGENCY');
      if (agencies.length > 0) {
        const bookingResults = await Promise.allSettled(
          agencies.map((ag) => reservationApi.getReservationsByOwner(ag.id))
        );
        const map = {};
        agencies.forEach((ag, idx) => {
          const r = bookingResults[idx];
          map[ag.id] =
            r.status === 'fulfilled' && Array.isArray(r.value?.data) ? r.value.data : [];
        });
        setAgencyBookingsMap(map);
      } else {
        setAgencyBookingsMap({});
      }
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401) {
        logout();
        navigate('/admin', { replace: true });
        return;
      }
      if (status === 403) {
        navigate(getDashboardPathForRole(normalizeRole(currentUser?.role)), { replace: true });
        return;
      }
      setError(err?.response?.data?.message || 'Unable to verify administrator session.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminOverview();
  }, []);

  const approvalsMap = useMemo(() => getEquipmentApprovalsMap(), [equipments]);

  const userStats = useMemo(() => {
    const members = users.filter((u) => u.role === 'USER').length;
    const agencies = users.filter((u) => u.role === 'AGENCY').length;
    const verifiedAgencies = users.filter(
      (u) => u.role === 'AGENCY' && u.agencyVerificationStatus === 'VERIFIED'
    ).length;
    const pendingAgencies = users.filter(
      (u) => u.role === 'AGENCY' && (u.agencyVerificationStatus || 'PENDING') === 'PENDING'
    ).length;
    return {
      total: users.length,
      members,
      agencies,
      verifiedAgencies,
      pendingAgencies,
    };
  }, [users]);

  const agencyAnalytics = useMemo(() => {
    const agencies = users.filter((u) => u.role === 'AGENCY');
    return agencies.map((ag) => {
      const agMachines = equipments.filter((e) => Number(e.ownerId) === Number(ag.id));
      const agBookings = agencyBookingsMap[ag.id] || [];
      const confirmedOrCompleted = agBookings.filter(
        (b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED'
      );
      const reservedMachinesCount = agMachines.filter(
        (m) =>
          m.isAvailable === false ||
          isEquipmentBooked(m.id) ||
          confirmedOrCompleted.some((b) => Number(b.equipmentId) === Number(m.id))
      ).length;
      const pendingApprovalCount = agMachines.filter(
        (m) => approvalsMap[String(m.id)]?.status === 'PENDING'
      ).length;

      const grossVolume = confirmedOrCompleted.reduce(
        (sum, b) => sum + Number(b.totalPrice || 0),
        0
      );
      const platformCommission = Math.round(grossVolume * 0.05 * 100) / 100;

      const displayName =
        [ag.firstName, ag.lastName].filter(Boolean).join(' ') || ag.username || `Agency #${ag.id}`;

      return {
        id: ag.id,
        name: displayName,
        username: ag.username,
        verificationStatus: ag.agencyVerificationStatus || 'PENDING',
        machinesCount: agMachines.length,
        pendingApprovalCount,
        reservedMachinesCount,
        totalBookings: agBookings.length,
        confirmedBookings: confirmedOrCompleted.length,
        grossVolume,
        platformCommission,
      };
    });
  }, [users, equipments, agencyBookingsMap, approvalsMap]);

  const financialStats = useMemo(() => {
    const paymentGross = payments
      .filter((p) => p.status === 'SUCCESS')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const agencyGross = agencyAnalytics.reduce((sum, a) => sum + a.grossVolume, 0);
    const totalVolume = Math.max(paymentGross, agencyGross);
    const totalCommission = Math.round(totalVolume * 0.05 * 100) / 100;
    const totalReserved = equipments.filter(
      (e) => e.isAvailable === false || isEquipmentBooked(e.id)
    ).length;
    const pendingMachines = equipments.filter(
      (e) => approvalsMap[String(e.id)]?.status === 'PENDING'
    ).length;

    return {
      totalVolume,
      totalCommission,
      totalMachines: equipments.length,
      totalReserved,
      pendingMachines,
    };
  }, [payments, agencyAnalytics, equipments, approvalsMap]);

  const categoryChartData = useMemo(() => {
    const counts = {};
    equipments.forEach((eq) => {
      const cat = CATEGORY_LABELS[eq.category] || eq.category || 'Other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([label, value], idx) => ({
        label,
        value,
        color: DONUT_COLORS[idx % DONUT_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [equipments]);

  const bookingStatusChartData = useMemo(() => {
    const allBookings = Object.values(agencyBookingsMap).flat();
    const map = { CONFIRMED: 0, PENDING: 0, COMPLETED: 0, CANCELLED: 0 };
    allBookings.forEach((b) => {
      const s = b.status || 'PENDING';
      map[s] = (map[s] || 0) + 1;
    });
    return [
      { label: 'Confirmed', value: map.CONFIRMED, color: '#16532D' },
      { label: 'Pending', value: map.PENDING, color: '#F59E0B' },
      { label: 'Completed', value: map.COMPLETED, color: '#10B981' },
      { label: 'Cancelled', value: map.CANCELLED, color: '#EF4444' },
    ];
  }, [agencyBookingsMap]);

  const maxAgencyMachines = Math.max(
    1,
    ...agencyAnalytics.map((a) => a.machinesCount)
  );
  const maxAgencyRevenue = Math.max(
    1,
    ...agencyAnalytics.map((a) => a.grossVolume)
  );

  const openReclamationsCount = reclamations.filter(
    (r) => r.status === 'OPEN' || r.status === 'IN_REVIEW'
  ).length;

  const recentUsers = useMemo(() => {
    return [...users].sort((a, b) => (b.id || 0) - (a.id || 0)).slice(0, 5);
  }, [users]);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
        {/* Clean Operations Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Admin Analytics &amp; Operations
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-[#1B6B3A] dark:text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-3 h-3" />
                Administrator
              </span>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Track agency fleets, machine reservations, platform commission (5%), and pending approvals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/admin/approvals"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approvals ({financialStats.pendingMachines})
            </Link>
            <Link
              to="/admin/reclamations"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <MessageSquareWarning className="w-3.5 h-3.5" />
              Reclamations ({openReclamationsCount})
            </Link>
            <button
              type="button"
              onClick={loadAdminOverview}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              Manage users
            </Link>
          </div>
        </header>

        {error && (
          <div className="flex items-center gap-2.5 p-4 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Platform Profit (5%)
              </p>
              <TrendingUp className="w-4 h-4 text-[#1B6A2E] dark:text-emerald-400" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#1B6A2E] dark:text-emerald-400 mt-1">
              {loading ? '—' : `€${financialStats.totalCommission.toLocaleString()}`}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              From €{financialStats.totalVolume.toLocaleString()} gross volume
            </p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Machines &amp; Reserved
              </p>
              <Tractor className="w-4 h-4 text-gray-400" />
            </div>
            <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
              {loading ? '—' : `${financialStats.totalReserved} / ${financialStats.totalMachines}`}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Reserved vs total catalog machines
            </p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Partner Agencies
              </p>
              <Building2 className="w-4 h-4 text-gray-400" />
            </div>
            <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
              {loading ? '—' : userStats.agencies}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {userStats.verifiedAgencies} verified · {userStats.pendingAgencies} pending · {userStats.members} clients
            </p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Moderation Queue
              </p>
              <MessageSquareWarning className="w-4 h-4 text-amber-500" />
            </div>
            <p className="font-display text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
              {loading ? '—' : financialStats.pendingMachines + openReclamationsCount}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {financialStats.pendingMachines} machines · {openReclamationsCount} reclamations
            </p>
          </div>
        </div>

        {/* Visual Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Bar Chart: Fleet & Revenue per Agency */}
          <div className="lg:col-span-6 bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-white/10">
              <div>
                <h2 className="font-display text-sm font-bold text-gray-900 dark:text-white">
                  Agency Fleet &amp; Commission Comparison
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Listed vs reserved machines and gross volume per agency
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#16532D]" />
                  Listed
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
                  Reserved
                </span>
              </div>
            </div>

            {agencyAnalytics.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400 py-8 text-center">
                No partner agencies registered yet.
              </p>
            ) : (
              <div className="space-y-4">
                {agencyAnalytics.map((ag) => {
                  const totalPct = Math.round((ag.machinesCount / maxAgencyMachines) * 100);
                  const reservedPct = Math.round(
                    (ag.reservedMachinesCount / maxAgencyMachines) * 100
                  );
                  const revPct = Math.round((ag.grossVolume / maxAgencyRevenue) * 100);
                  return (
                    <div key={ag.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-gray-900 dark:text-white truncate">
                          {ag.name}
                        </span>
                        <span className="text-gray-500 dark:text-gray-400 tabular-nums shrink-0">
                          {ag.machinesCount} machines ({ag.reservedMachinesCount} reserved) ·{' '}
                          <span className="font-semibold text-[#1B6A2E] dark:text-emerald-400">
                            +€{ag.platformCommission} profit
                          </span>
                        </span>
                      </div>

                      <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden flex">
                        <div
                          className="h-full bg-[#16532D] transition-all duration-300"
                          style={{ width: `${Math.max(totalPct - reservedPct, 0)}%` }}
                          title={`Available: ${ag.machinesCount - ag.reservedMachinesCount}`}
                        />
                        <div
                          className="h-full bg-amber-500 transition-all duration-300"
                          style={{ width: `${reservedPct}%` }}
                          title={`Reserved: ${ag.reservedMachinesCount}`}
                        />
                      </div>

                      {ag.grossVolume > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-gray-400 w-14 shrink-0">Revenue</span>
                          <div className="h-1.5 flex-1 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${revPct}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-mono text-gray-500 dark:text-gray-400">
                            €{ag.grossVolume.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Donut Charts: Categories + Booking Status */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5 flex flex-col justify-between">
              <h2 className="font-display text-sm font-bold text-gray-900 dark:text-white mb-4">
                Fleet by Category
              </h2>
              <DonutChart
                items={categoryChartData}
                centerValue={equipments.length}
                centerLabel="Machines"
              />
            </div>

            <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5 flex flex-col justify-between">
              <h2 className="font-display text-sm font-bold text-gray-900 dark:text-white mb-4">
                Booking Statuses
              </h2>
              <DonutChart
                items={bookingStatusChartData}
                centerValue={bookingStatusChartData.reduce((s, i) => s + i.value, 0)}
                centerLabel="Bookings"
              />
            </div>
          </div>
        </div>

        {/* Detailed Per-Agency Statistics Table */}
        <section className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#1B6A2E] dark:text-emerald-400" />
              <h2 className="font-display text-sm font-bold text-gray-900 dark:text-white">
                Agency Performance &amp; Commission Breakdown
              </h2>
            </div>
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] dark:text-emerald-400 hover:underline"
            >
              Manage agencies <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {agencyAnalytics.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-500 dark:text-gray-400">
              No agencies found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-white/[0.03] border-b border-gray-200 dark:border-white/10 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    <th className="py-3 px-5">Agency</th>
                    <th className="py-3 px-4">Verification</th>
                    <th className="py-3 px-4 text-right">Machines Listed</th>
                    <th className="py-3 px-4 text-right">Reserved</th>
                    <th className="py-3 px-4 text-right">Bookings</th>
                    <th className="py-3 px-4 text-right">Gross Volume</th>
                    <th className="py-3 px-5 text-right">AgriLoc Profit (5%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                  {agencyAnalytics.map((ag) => (
                    <tr
                      key={ag.id}
                      className="hover:bg-gray-50 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-gray-900 dark:text-white">{ag.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          #{ag.id} · @{ag.username}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            ag.verificationStatus === 'VERIFIED'
                              ? 'bg-emerald-500/10 text-[#1B6A2E] dark:text-emerald-400 border-emerald-500/25'
                              : ag.verificationStatus === 'SUSPENDED'
                                ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
                                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                          }`}
                        >
                          {ag.verificationStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-gray-900 dark:text-white tabular-nums">
                        {ag.machinesCount}
                        {ag.pendingApprovalCount > 0 && (
                          <span className="ml-1 text-[11px] text-amber-600 dark:text-amber-400 font-normal">
                            ({ag.pendingApprovalCount} pending)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                        {ag.reservedMachinesCount}
                      </td>
                      <td className="py-3.5 px-4 text-right text-gray-700 dark:text-gray-300 tabular-nums">
                        {ag.confirmedBookings} / {ag.totalBookings}
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-gray-900 dark:text-white tabular-nums">
                        €{ag.grossVolume.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right font-bold text-[#1B6A2E] dark:text-emerald-400 tabular-nums">
                        +€{ag.platformCommission.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Bottom Row: Recent Accounts & Reclamations */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <DashboardSlot
            title="Recent accounts"
            subtitle="Latest registered users and agencies"
            moduleTag="User service"
            icon={Users}
            className="lg:col-span-2"
            action={
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] dark:text-emerald-400 hover:underline"
              >
                Full directory <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            {loading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-12 bg-gray-100 dark:bg-white/5 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : recentUsers.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 py-6 text-center">
                No users found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-white/10 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-4">User</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 pl-4 text-right">Email status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                    {recentUsers.map((u) => {
                      const isVerified = u.emailVerified === true || u.verified === true;
                      return (
                        <tr key={u.id}>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {[u.firstName, u.lastName].filter(Boolean).join(' ') || u.username}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              @{u.username} · {u.email}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 text-[#1B6A2E] dark:text-emerald-400">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 pl-4 text-right">
                            {isVerified ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 text-[#1B6A2E] dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                <Clock className="w-3.5 h-3.5" />
                                Pending
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </DashboardSlot>

          <DashboardSlot
            title="Reclamations & disputes"
            subtitle="Recent reports awaiting review"
            moduleTag="Moderation"
            icon={MessageSquareWarning}
            action={
              <Link
                to="/admin/reclamations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] dark:text-emerald-400 hover:underline"
              >
                Open <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <div className="space-y-3">
              {reclamations.slice(0, 3).map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {rec.id}
                    </span>
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      {rec.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-gray-900 dark:text-white mt-1 truncate">
                    {rec.subject}
                  </p>
                </div>
              ))}
              <Link
                to="/admin/reclamations"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16532D] hover:bg-[#124425] text-white text-xs font-semibold transition-colors"
              >
                Review reclamations
              </Link>
            </div>
          </DashboardSlot>
        </div>
      </div>
    </Layout>
  );
}
