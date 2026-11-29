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
  Tractor,
  LogOut,
  User,
  Loader2,
} from 'lucide-react';
import { getAllUsers, updateRole, deleteUser, ROLES } from '../api/userApi';
import { useAuth } from '../context/AuthContext';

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

  const [roleChangeTarget, setRoleChangeTarget] = useState(null); // { user, newRole }
  const [deleteTarget, setDeleteTarget] = useState(null);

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
      const res = await getAllUsers();
      const data = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setUsers(data);
    } catch (err) {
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
      if (!q) return true;
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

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

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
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
    <div className="min-h-screen bg-[#F7F5EF] font-sans text-gray-900">
      {/* Header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <Link to="/profile" className="flex items-center gap-2.5 hover:opacity-85 transition-opacity">
          <div className="w-9 h-9 bg-[#1B6A2E] rounded-xl flex items-center justify-center shadow-xs">
            <Tractor className="w-5 h-5 text-white" />
          </div>
          <span className="font-display text-[#1B6A2E] font-extrabold text-lg">AgriLoc</span>
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-gray-500 hidden sm:inline">
            Signed in as <strong className="text-gray-800">Administrator</strong>
          </span>
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <User className="w-3.5 h-3.5 text-[#1B6A2E]" />
            My profile
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-gray-200 text-gray-700 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pb-10 space-y-6">
        {/* Hero Banner */}
        <section className="bg-[#1B6A2E] rounded-[20px] p-6 sm:p-8 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold uppercase tracking-wide mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>AgriLoc Administration</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">Users Management</h1>
            <p className="text-sm text-white/80 mt-1">
              View registered accounts, assign roles (USER, AGENCY, ADMIN), or remove users.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center">
            <span className="px-3 py-1.5 rounded-full bg-white/15 text-xs font-bold text-white">
              {users.length} {users.length === 1 ? 'user' : 'users'}
            </span>
            <button
              type="button"
              onClick={fetchUsers}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#1B6A2E] hover:bg-green-50 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </section>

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
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
          {/* Card Header + Search & Role Filter */}
          <div className="px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#1B6A2E]" />
              <h2 className="font-bold text-gray-900">Users list</h2>
              <span className="ml-1 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">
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
                  style={{ colorScheme: 'light' }}
                  className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-xl border border-gray-300 bg-white text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter by role"
                style={{ colorScheme: 'light' }}
                className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 cursor-pointer"
              >
                <option value="ALL">All roles</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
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
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <th className="py-3.5 px-5">ID</th>
                    <th className="py-3.5 px-5">User</th>
                    <th className="py-3.5 px-5">Username</th>
                    <th className="py-3.5 px-5">Email</th>
                    <th className="py-3.5 px-5">Role</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredUsers.map((user) => {
                    const isSelf = user.id === currentUser?.id;
                    const fullName =
                      [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
                    return (
                      <tr key={user.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="py-4 px-5 text-xs font-semibold text-gray-500">
                          #{user.id}
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#EDF7F0] text-[#1B6A2E] border border-green-200 font-bold text-xs flex items-center justify-center uppercase shrink-0">
                              {getInitials(user)}
                            </div>
                            <div className="font-semibold text-gray-900 whitespace-nowrap">
                              {fullName}
                              {isSelf && (
                                <span className="ml-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                  You
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-5 text-gray-700 font-medium whitespace-nowrap">
                          @{user.username}
                        </td>
                        <td className="py-4 px-5 text-gray-600 whitespace-nowrap">{user.email}</td>
                        <td className="py-4 px-5">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${roleBadgeClass(
                              user.role
                            )}`}
                          >
                            {user.role}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <select
                              value={user.role}
                              disabled={busyId === user.id || isSelf}
                              onChange={(e) => {
                                const newRole = e.target.value;
                                if (newRole !== user.role) {
                                  setRoleChangeTarget({ user, newRole });
                                }
                              }}
                              title={
                                isSelf
                                  ? 'You cannot change your own role'
                                  : `Change role for ${user.username}`
                              }
                              aria-label={`Change role for ${user.username}`}
                              style={{ colorScheme: 'light' }}
                              className="px-2.5 py-1.5 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(user)}
                              disabled={busyId === user.id || isSelf}
                              title={
                                isSelf
                                  ? 'You cannot delete your own account'
                                  : `Delete @${user.username}`
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200/80 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
      </main>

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
    </div>
  );
}
