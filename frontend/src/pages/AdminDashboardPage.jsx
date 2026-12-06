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
} from 'lucide-react';
import Layout from '../components/Layout';
import DashboardSlot from '../components/DashboardSlot';
import { getAllUsers, verifyAdminSession } from '../api/userApi';
import { paymentApi } from '../api/paymentApi';
import { getStoredReclamations } from './AdminReclamationsPage';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes';

export default function AdminDashboardPage() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [reclamations, setReclamations] = useState(getStoredReclamations);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminOverview = async () => {
    setLoading(true);
    setError('');
    setReclamations(getStoredReclamations());
    try {
      await verifyAdminSession();
      const [usersRes, paymentsRes] = await Promise.all([
        getAllUsers(),
        paymentApi.getAllPayments().catch(() => ({ data: [] })),
      ]);
      const list = Array.isArray(usersRes?.data)
        ? usersRes.data
        : Array.isArray(usersRes)
          ? usersRes
          : [];
      setUsers(list);
      const paymentList = Array.isArray(paymentsRes?.data)
        ? paymentsRes.data
        : paymentsRes?.data?.content ?? [];
      setPayments(paymentList);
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

  const stats = useMemo(() => {
    const members = users.filter((u) => u.role === 'USER').length;
    const agencies = users.filter((u) => u.role === 'AGENCY').length;
    const admins = users.filter((u) => u.role === 'ADMIN').length;
    const verified = users.filter((u) => u.emailVerified === true || u.verified === true).length;
    const unverified = users.length - verified;
    return {
      total: users.length,
      members,
      agencies,
      admins,
      verified,
      unverified,
    };
  }, [users]);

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
                Admin Dashboard
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-[#1B6B3A] dark:text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-3 h-3" />
                Administrator
              </span>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Monitor accounts, agency verification requests, and platform modules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/admin/approvals"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approvals
            </Link>
            <Link
              to="/admin/reclamations"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <MessageSquareWarning className="w-3.5 h-3.5" />
              Reclamations
            </Link>
            <Link
              to="/admin/payments"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Payments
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
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Total users
            </p>
            <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
              {loading ? '—' : stats.total}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {stats.members} Members · {stats.agencies} Agencies · {stats.admins} Admins
            </p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Verified emails
            </p>
            <p className="font-display text-2xl font-extrabold text-[#1B6A2E] dark:text-emerald-400 mt-1">
              {loading ? '—' : stats.verified}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Accounts allowed to sign in</p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Pending verification
            </p>
            <p className="font-display text-2xl font-extrabold text-amber-700 dark:text-amber-400 mt-1">
              {loading ? '—' : stats.unverified}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Blocked until email verified</p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-5">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Open reclamations
            </p>
            <p className="font-display text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
              {reclamations.filter((r) => r.status === 'OPEN' || r.status === 'IN_REVIEW').length}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Disputes &amp; reports awaiting review
            </p>
          </div>
        </div>

        {/* Users Summary + Module Slots */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <DashboardSlot
            title="Recent accounts"
            subtitle="Latest registered accounts and verification status"
            moduleTag="User service"
            icon={Users}
            className="lg:col-span-2"
            action={
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] hover:underline"
              >
                Full directory <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            {loading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-12 bg-gray-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : recentUsers.length === 0 ? (
              <p className="text-sm text-gray-500 py-6 text-center">No users found.</p>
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

          {/* [INTEGRATION SLOT: Reclamations & Disputes] */}
          <DashboardSlot
            title="Reclamations & disputes"
            subtitle="Recent user and agency reports requiring review"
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
              {reclamations.slice(0, 2).map((rec) => (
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

          {/* [INTEGRATION SLOT: Admin Reservations Supervision] */}
          <DashboardSlot
            title="Reservations supervision"
            subtitle="Global booking volume and dispute monitoring"
            moduleTag="Reservations module"
            icon={Calendar}
          >
            <div className="rounded-lg border border-dashed border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] p-4">
              <p className="text-xs text-gray-600 dark:text-gray-300">
                Reserved integration zone for platform-wide reservation analytics and status filters.
              </p>
            </div>
          </DashboardSlot>

          {/* [INTEGRATION SLOT: Admin Payments & Commissions] */}
          <DashboardSlot
            title="Payments & commissions"
            subtitle="Platform transaction health and revenue reports"
            moduleTag="Payments module"
            icon={CreditCard}
            className="lg:col-span-2"
            action={
              <Link
                to="/admin/payments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] dark:text-emerald-400 hover:underline"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            {(() => {
              const successPayments = payments.filter((p) => p.status === 'SUCCESS');
              const failedCount = payments.filter((p) => p.status === 'FAILED').length;
              const pendingCount = payments.filter((p) => p.status === 'PENDING').length;
              const totalVolume = successPayments.reduce(
                (sum, p) => sum + Number(p.amount || 0),
                0
              );
              const totalCommissions = Number((totalVolume * 0.05).toFixed(2));

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.03] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Total volume (GMV)
                      </p>
                      <p className="font-display text-xl font-bold text-gray-900 dark:text-white mt-1">
                        {totalVolume.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 dark:border-emerald-500/20 bg-[#EDF7F0] dark:bg-emerald-500/10 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1B6A2E] dark:text-emerald-400">
                        Commissions (5%)
                      </p>
                      <p className="font-display text-xl font-bold text-[#1B6A2E] dark:text-emerald-300 mt-1">
                        {totalCommissions.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH
                      </p>
                    </div>
                    <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.03] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Successful txns
                      </p>
                      <p className="font-display text-xl font-bold text-gray-900 dark:text-white mt-1">
                        {successPayments.length}
                      </p>
                    </div>
                    <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.03] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Failed / Pending
                      </p>
                      <p className="font-display text-xl font-bold text-gray-900 dark:text-white mt-1">
                        {failedCount} / {pendingCount}
                      </p>
                    </div>
                  </div>

                  {payments.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] p-4 text-center">
                      <p className="text-xs text-gray-600 dark:text-gray-300">
                        No payment transactions recorded yet.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 dark:divide-white/10 rounded-lg border border-gray-200 dark:border-white/10">
                      {payments.slice(0, 6).map((p) => {
                        const commission = Number((Number(p.amount || 0) * 0.05).toFixed(2));
                        return (
                          <div key={p.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                {p.transactionId || `Payment #${p.id}`} · Reservation #{p.reservationId}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                User #{p.userId || '—'} · {p.paymentMethod || 'CARD'} ·{' '}
                                {p.paymentDate ? String(p.paymentDate).slice(0, 16).replace('T', ' ') : '—'}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                  p.status === 'SUCCESS'
                                    ? 'bg-emerald-500/10 text-[#1B6A2E] dark:text-emerald-400'
                                    : p.status === 'FAILED'
                                      ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                }`}
                              >
                                {p.status}
                              </span>
                              <div className="text-right">
                                <p className="text-sm font-bold text-gray-900 dark:text-white">
                                  {Number(p.amount || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH
                                </p>
                                <p className="text-[11px] text-[#1B6A2E] dark:text-emerald-400">
                                  Fee: {commission.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </DashboardSlot>
        </div>
      </div>
    </Layout>
  );
}
