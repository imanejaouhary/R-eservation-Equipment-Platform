import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  Tractor,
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
import { equipmentApi } from '../api/equipmentApi';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes';

export default function AdminDashboardPage() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [equipmentCount, setEquipmentCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminOverview = async () => {
    setLoading(true);
    setError('');
    try {
      await verifyAdminSession();
      const [usersRes, equipRes] = await Promise.allSettled([
        getAllUsers(),
        equipmentApi.getEquipments({ size: 1 }),
      ]);

      if (usersRes.status === 'fulfilled') {
        const list = Array.isArray(usersRes.value?.data)
          ? usersRes.value.data
          : Array.isArray(usersRes.value)
            ? usersRes.value
            : [];
        setUsers(list);
      } else {
        setError(
          usersRes.reason?.response?.data?.message || 'Unable to load users overview.'
        );
      }

      if (equipRes.status === 'fulfilled') {
        const count =
          equipRes.value?.data?.totalElements ??
          (Array.isArray(equipRes.value?.data) ? equipRes.value.data.length : 0);
        setEquipmentCount(count);
      } else {
        setEquipmentCount(null);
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Hero Banner */}
        <section className="bg-[#1B6A2E] rounded-[20px] p-6 sm:p-8 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold uppercase tracking-wide mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>AgriLoc Administration</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Platform Admin Dashboard
            </h1>
            <p className="text-sm text-white/85 mt-1 max-w-2xl">
              Monitor accounts, email verification status, roles, and supervise platform modules from a single place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#E5A93C] text-gray-900 hover:bg-[#d89b2d] transition-colors shadow-xs"
            >
              <Users className="w-4 h-4" />
              Manage users
            </Link>
            <Link
              to="/equipments/manage"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-[#1B6A2E] hover:bg-green-50 transition-colors shadow-xs"
            >
              <Tractor className="w-4 h-4" />
              Manage equipments
            </Link>
            <button
              type="button"
              onClick={loadAdminOverview}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/60 text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </section>

        {error && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Total users
            </p>
            <p className="font-display text-2xl font-extrabold text-gray-900 mt-1">
              {loading ? '—' : stats.total}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {stats.members} Members · {stats.agencies} Agencies · {stats.admins} Admins
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Verified emails
            </p>
            <p className="font-display text-2xl font-extrabold text-[#1B6A2E] mt-1">
              {loading ? '—' : stats.verified}
            </p>
            <p className="text-xs text-gray-500 mt-1">Accounts allowed to sign in</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Pending verification
            </p>
            <p className="font-display text-2xl font-extrabold text-amber-700 mt-1">
              {loading ? '—' : stats.unverified}
            </p>
            <p className="text-xs text-gray-500 mt-1">Blocked until email verified</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Catalog equipments
            </p>
            <p className="font-display text-2xl font-extrabold text-gray-900 mt-1">
              {equipmentCount === null ? '—' : equipmentCount}
            </p>
            <p className="text-xs text-gray-500 mt-1">Equipment service live count</p>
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
                    <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      <th className="py-2.5 pr-4">User</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 pl-4 text-right">Email status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentUsers.map((u) => {
                      const isVerified = u.emailVerified === true || u.verified === true;
                      return (
                        <tr key={u.id}>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-gray-900">
                              {[u.firstName, u.lastName].filter(Boolean).join(' ') || u.username}
                            </p>
                            <p className="text-xs text-gray-500">
                              @{u.username} · {u.email}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EDF7F0] text-[#1B6A2E]">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 pl-4 text-right">
                            {isVerified ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EDF7F0] text-[#1B6A2E]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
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

          {/* [INTEGRATION SLOT: Admin Equipment Moderation] */}
          <DashboardSlot
            title="Equipment moderation"
            subtitle="Supervise agency listings and availability"
            moduleTag="Equipment module"
            icon={Tractor}
            action={
              <Link
                to="/equipments/manage"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6A2E] hover:underline"
              >
                Open <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <div className="rounded-xl border border-dashed border-gray-200 bg-[#F7F5EF]/60 p-4 space-y-3">
              <p className="text-xs text-gray-600">
                Reserved integration zone for admin equipment approval, category stats, and moderation actions.
              </p>
              <Link
                to="/equipments/manage"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B6A2E] text-white text-xs font-semibold hover:bg-[#15572F]"
              >
                Inspect equipments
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
            <div className="rounded-xl border border-dashed border-gray-200 bg-[#F7F5EF]/60 p-4">
              <p className="text-xs text-gray-600">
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
          >
            <div className="rounded-xl border border-dashed border-gray-200 bg-[#F7F5EF]/60 p-4">
              <p className="text-xs text-gray-600">
                Reserved integration zone for admin financial KPIs, payment logs, and service fee summaries.
              </p>
            </div>
          </DashboardSlot>
        </div>
      </div>
    </Layout>
  );
}
