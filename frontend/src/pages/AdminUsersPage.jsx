import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Trash2,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Search,
  Loader2,
  Clock,
  LayoutDashboard,
  Building2,
} from 'lucide-react';
import Layout from '../components/Layout';
import CustomSelect from '../components/CustomSelect';
import {
  getAllUsers,
  verifyAdminSession,
  updateRole,
  deleteUser,
  getAgencyProfile,
  updateAgencyVerification,
  ROLES,
  AGENCY_VERIFICATION_STATUSES,
} from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes';

export default function AdminUsersPage() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', message: string }
  const [busyId, setBusyId] = useState(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [verifiedFilter, setVerifiedFilter] = useState('ALL');

  const [roleChangeTarget, setRoleChangeTarget] = useState(null); // { user, newRole }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [agencyInspectTarget, setAgencyInspectTarget] = useState(null);
  const [agencyProfileData, setAgencyProfileData] = useState(null);
  const [agencyLoading, setAgencyLoading] = useState(false);
  const [agencyStatusInput, setAgencyStatusInput] = useState('PENDING');
  const [agencyNotesInput, setAgencyNotesInput] = useState('');
  const [agencyConfirmAction, setAgencyConfirmAction] = useState(null); // { user, targetStatus, actionLabel, notes }

  const showToast = (type, message) => {
    setToast({ type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      await verifyAdminSession();
      const res = await getAllUsers();
      const data = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setUsers(data);
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) {
        logout();
        navigate('/admin', { replace: true });
        return;
      }
      if (status === 403) {
        navigate(getDashboardPathForRole(normalizeRole(currentUser?.role)), { replace: true });
        return;
      }
      setError(err.response?.data?.message || 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      const isVerified = u.emailVerified === true || u.verified === true;
      if (verifiedFilter === 'VERIFIED' && !isVerified) return false;
      if (verifiedFilter === 'PENDING' && isVerified) return false;
      if (!q) return true;
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, verifiedFilter]);

  const confirmRoleChange = async () => {
    if (!roleChangeTarget) return;
    const { user, newRole } = roleChangeTarget;
    setBusyId(user.id);
    try {
      const res = await updateRole(user.id, { role: newRole });
      const updated = res?.data ?? res;
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, ...updated, role: updated?.role || newRole } : u))
      );
      showToast('success', `Role updated to ${newRole} for @${user.username}.`);
      setRoleChangeTarget(null);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to update role.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const user = deleteTarget;
    setBusyId(user.id);
    try {
      await deleteUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      showToast('success', `User @${user.username} deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to delete user.');
    } finally {
      setBusyId(null);
    }
  };

  const openAgencyInspect = async (user) => {
    setAgencyInspectTarget(user);
    setAgencyProfileData(null);
    setAgencyLoading(true);
    try {
      const res = await getAgencyProfile(user.id);
      const data = res?.data ?? res;
      setAgencyProfileData(data);
      setAgencyStatusInput(data?.verificationStatus || 'PENDING');
      setAgencyNotesInput(data?.verificationNotes || '');
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Unable to load agency profile.');
      setAgencyInspectTarget(null);
    } finally {
      setAgencyLoading(false);
    }
  };

  const isCurrentUserAdmin = currentUser?.role === 'ADMIN';

  const requestAgencyStatusChange = (user, targetStatus, actionLabel, notes = '') => {
    if (!isCurrentUserAdmin) {
      showToast('error', 'Only administrators can modify agency verification status.');
      return;
    }
    if (!user || user.role !== 'AGENCY') return;
    setAgencyConfirmAction({
      user,
      targetStatus,
      actionLabel,
      notes,
    });
  };

  const confirmAgencyStatusChange = async () => {
    if (!agencyConfirmAction) return;
    if (!isCurrentUserAdmin) {
      showToast('error', 'Only administrators can modify agency verification status.');
      setAgencyConfirmAction(null);
      return;
    }

    const { user, targetStatus, notes } = agencyConfirmAction;
    setBusyId(user.id);
    try {
      const res = await updateAgencyVerification(user.id, {
        status: targetStatus,
        notes,
      });
      const updated = res?.data ?? res;
      const resolvedStatus = updated?.verificationStatus || targetStatus;

      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, agencyVerificationStatus: resolvedStatus } : u
        )
      );
      if (agencyInspectTarget?.id === user.id) {
        setAgencyProfileData(updated);
        setAgencyStatusInput(resolvedStatus);
        setAgencyNotesInput(updated?.verificationNotes || '');
      }
      showToast(
        'success',
        `Agency @${user.username} is now ${resolvedStatus}.`
      );
      setAgencyConfirmAction(null);
      setAgencyInspectTarget(null);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to update agency verification.');
    } finally {
      setBusyId(null);
    }
  };

  const saveAgencyVerification = () => {
    if (!agencyInspectTarget) return;
    const actionLabel =
      agencyStatusInput === 'VERIFIED'
        ? agencyInspectTarget.agencyVerificationStatus === 'SUSPENDED'
          ? 'Reactivate'
          : 'Approve'
        : agencyStatusInput === 'SUSPENDED'
          ? 'Suspend'
          : 'Set Pending';
    requestAgencyStatusChange(agencyInspectTarget, agencyStatusInput, actionLabel, agencyNotesInput);
  };

  const roleBadgeClass = (role) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-[#1B6A2E] text-white border-[#1B6A2E]';
      case 'AGENCY':
        return 'bg-[#E5A93C] text-gray-900 border-[#E5A93C]';
      default:
        return 'bg-[#EDF7F0] text-[#1B6A2E] border-green-200';
    }
  };

  const getInitials = (u) => {
    const init = `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase();
    return init || u.username?.[0]?.toUpperCase() || 'U';
  };

  return (
    <Layout>
      <div className="py-7">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          {/* Clean Header */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Users Management
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-[#1B6B3A] dark:text-emerald-400 border border-emerald-500/20">
                  {users.length} {users.length === 1 ? 'user' : 'users'}
                </span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                View registered accounts, verification status, assign roles, or inspect agency dossiers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 text-xs font-semibold transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Admin Dashboard
              </Link>
              <button
                type="button"
                onClick={fetchUsers}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16532D] hover:bg-[#124425] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </header>

        {/* Toast Notification */}
        {toast && (
          <div
            className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-sm font-medium ${
              toast.type === 'success'
                ? 'bg-[#EDF7F0] border-green-200 text-[#1B6A2E]'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {/* Error Banner with Retry */}
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchUsers}
              className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Users Table Card */}
        <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10">
          {/* Card Header + Search & Role Filter */}
          <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#1B6A2E] dark:text-emerald-400" />
              <h2 className="font-bold text-sm text-gray-900 dark:text-white">Users list</h2>
              <span className="ml-1 px-2 py-0.5 rounded bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 text-xs font-semibold">
                {filteredUsers.length} {filteredUsers.length === 1 ? 'user' : 'users'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, username, email..."
                  className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D110E] text-xs text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:border-[#1B6B3A] dark:focus:border-emerald-500 focus:ring-2 focus:ring-[#1B6B3A]/15"
                />
              </div>

              <CustomSelect
                variant="compact"
                value={roleFilter}
                onChange={setRoleFilter}
                options={[
                  { value: 'ALL', label: 'All roles' },
                  ...ROLES.map((r) => ({ value: r, label: r })),
                ]}
              />

              <CustomSelect
                variant="compact"
                value={verifiedFilter}
                onChange={setVerifiedFilter}
                options={[
                  { value: 'ALL', label: 'All statuses' },
                  { value: 'VERIFIED', label: 'Verified' },
                  { value: 'PENDING', label: 'Pending verification' },
                ]}
              />
            </div>
          </div>

          {/* Table States */}
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-12 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-500">No users found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-white/[0.03] border-b border-gray-200 dark:border-white/10 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/10 text-sm">
                  {filteredUsers.map((user) => {
                    const isSelf = user.id === currentUser?.id;
                    const isVerified = user.emailVerified === true || user.verified === true;
                    const fullName =
                      [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
                    return (
                      <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-[#EDF7F0] dark:bg-emerald-950/60 text-[#1B6A2E] dark:text-emerald-400 border border-green-200 dark:border-emerald-800 font-bold text-xs flex items-center justify-center uppercase shrink-0">
                              {getInitials(user)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-gray-900 dark:text-white whitespace-nowrap flex items-center gap-2">
                                <span>{fullName}</span>
                                {isSelf && (
                                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300">
                                    You
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                #{user.id} · @{user.username}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">{user.email}</td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {isVerified ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-[#EDF7F0] dark:bg-emerald-950/60 text-[#1B6A2E] dark:text-emerald-400 border border-green-200/70 dark:border-emerald-800/70">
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
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border ${roleBadgeClass(
                                user.role
                              )}`}
                            >
                              {user.role}
                            </span>
                            {user.role === 'AGENCY' && (
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                                  user.agencyVerificationStatus === 'VERIFIED'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                                    : user.agencyVerificationStatus === 'SUSPENDED'
                                      ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/70'
                                      : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70'
                                }`}
                              >
                                {user.agencyVerificationStatus || 'PENDING'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {user.role === 'AGENCY' && isCurrentUserAdmin && (
                              <>
                                {(user.agencyVerificationStatus || 'PENDING') === 'PENDING' && (
                                  <button
                                    type="button"
                                    disabled={busyId === user.id}
                                    onClick={() => requestAgencyStatusChange(user, 'VERIFIED', 'Approve')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#16532D] hover:bg-[#124425] disabled:opacity-50 transition-colors cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                )}
                                {user.agencyVerificationStatus === 'VERIFIED' && (
                                  <button
                                    type="button"
                                    disabled={busyId === user.id}
                                    onClick={() => requestAgencyStatusChange(user, 'SUSPENDED', 'Suspend')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-800/70 disabled:opacity-50 transition-colors cursor-pointer"
                                  >
                                    Suspend
                                  </button>
                                )}
                                {user.agencyVerificationStatus === 'SUSPENDED' && (
                                  <button
                                    type="button"
                                    disabled={busyId === user.id}
                                    onClick={() => requestAgencyStatusChange(user, 'VERIFIED', 'Reactivate')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-[#EDF7F0] dark:bg-emerald-950/50 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800/70 disabled:opacity-50 transition-colors cursor-pointer"
                                  >
                                    Reactivate
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openAgencyInspect(user)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-[#19261E] hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200 dark:border-white/15 transition-colors cursor-pointer"
                                >
                                  <Building2 className="w-3.5 h-3.5" />
                                  <span>Dossier</span>
                                </button>
                              </>
                            )}
                            <CustomSelect
                              variant="compact"
                              disabled={busyId === user.id || isSelf}
                              value={user.role}
                              onChange={(newRole) => {
                                if (newRole !== user.role) {
                                  setRoleChangeTarget({ user, newRole });
                                }
                              }}
                              options={ROLES.map((r) => ({ value: r, label: r }))}
                            />

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(user)}
                              disabled={busyId === user.id || isSelf}
                              title={
                                isSelf
                                  ? 'You cannot delete your own account'
                                  : `Delete @${user.username}`
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200/80 dark:border-red-800/70 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        </div>
      </div>

      {/* Role Change Confirmation Modal */}
      {roleChangeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Confirm role change</h3>
            <p className="text-sm text-gray-600 mb-5">
              Change role of{' '}
              <span className="font-semibold text-gray-900">
                @{roleChangeTarget.user.username}
              </span>{' '}
              from{' '}
              <span className="font-semibold text-gray-900">{roleChangeTarget.user.role}</span>{' '}
              to <span className="font-semibold text-[#1B6A2E]">{roleChangeTarget.newRole}</span>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={busyId === roleChangeTarget.user.id}
                onClick={() => setRoleChangeTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === roleChangeTarget.user.id}
                onClick={confirmRoleChange}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#1B6A2E] hover:bg-[#15572F] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {busyId === roleChangeTarget.user.id && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete user</h3>
            <p className="text-sm text-gray-600 mb-5">
              Delete user{' '}
              <span className="font-semibold text-gray-900">@{deleteTarget.username}</span>? This
              action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={confirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {busyId === deleteTarget.id && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Agency Professional Verification Modal */}
      {agencyInspectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">
                Agency verification · @{agencyInspectTarget.username}
              </h3>
            </div>

            {agencyLoading ? (
              <div className="py-8 text-center text-sm text-gray-500">Loading agency dossier...</div>
            ) : (
              <div className="space-y-3 text-xs text-gray-700">
                <div className="grid grid-cols-2 gap-2 bg-[#F7F5EF] p-3.5 rounded-xl border border-gray-200">
                  <div>
                    <span className="text-gray-500 block">Company name</span>
                    <strong className="text-gray-900">{agencyProfileData?.companyName || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-gray-500 block">City / Region</span>
                    <strong className="text-gray-900">
                      {[agencyProfileData?.city, agencyProfileData?.region].filter(Boolean).join(', ') || '—'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-gray-500 block">ICE</span>
                    <strong className="text-gray-900">{agencyProfileData?.ice || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-gray-500 block">IF / RC</span>
                    <strong className="text-gray-900">
                      {[agencyProfileData?.taxId, agencyProfileData?.tradeRegister].filter(Boolean).join(' · ') || '—'}
                    </strong>
                  </div>
                </div>

                {Array.isArray(agencyProfileData?.documents) && agencyProfileData.documents.length > 0 && (
                  <div className="space-y-1">
                    <span className="font-semibold text-gray-800 block">Supporting documents</span>
                    <ul className="space-y-1">
                      {agencyProfileData.documents.map((d, i) => (
                        <li key={i} className="flex items-center justify-between bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200">
                          <span>[{d.documentType}] {d.title}</span>
                          {d.fileUrl && (
                            <a href={d.fileUrl} target="_blank" rel="noreferrer" className="text-[#1B6A2E] font-semibold hover:underline">
                              Open
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-gray-800 mb-1">Verification status</label>
                  <CustomSelect
                    value={agencyStatusInput}
                    onChange={setAgencyStatusInput}
                    options={AGENCY_VERIFICATION_STATUSES.map((st) => ({ value: st, label: st }))}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-800 mb-1">Admin notes</label>
                  <textarea
                    rows={2}
                    value={agencyNotesInput}
                    onChange={(e) => setAgencyNotesInput(e.target.value)}
                    placeholder="Verification notes or suspension reason..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs text-gray-900"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAgencyInspectTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={agencyLoading || busyId === agencyInspectTarget.id}
                onClick={saveAgencyVerification}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#1B6A2E] hover:bg-[#15572F] disabled:opacity-50 cursor-pointer"
              >
                {busyId === agencyInspectTarget.id && <Loader2 className="w-4 h-4 animate-spin" />}
                Save status
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Agency Status Change Confirmation Modal */}
      {agencyConfirmAction && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 px-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">
              Confirm {agencyConfirmAction.actionLabel}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Are you sure you want to change agency{' '}
              <strong className="text-gray-900">@{agencyConfirmAction.user.username}</strong> status to{' '}
              <strong className="text-[#1B6A2E] dark:text-emerald-400">{agencyConfirmAction.targetStatus}</strong>?
            </p>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Admin notes (optional)
              </label>
              <textarea
                rows={2}
                value={agencyConfirmAction.notes}
                onChange={(e) =>
                  setAgencyConfirmAction((prev) => (prev ? { ...prev, notes: e.target.value } : null))
                }
                placeholder="Reason or verification notes..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs text-gray-900"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={busyId === agencyConfirmAction.user.id}
                onClick={() => setAgencyConfirmAction(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === agencyConfirmAction.user.id}
                onClick={confirmAgencyStatusChange}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50 cursor-pointer ${
                  agencyConfirmAction.targetStatus === 'SUSPENDED'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-[#1B6A2E] hover:bg-[#15572F]'
                }`}
              >
                {busyId === agencyConfirmAction.user.id && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirm {agencyConfirmAction.actionLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
