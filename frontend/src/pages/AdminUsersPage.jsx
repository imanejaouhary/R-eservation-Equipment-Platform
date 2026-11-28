import { useState, useEffect } from 'react';
import { Users, Trash2, ShieldCheck, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { getAllUsers, updateRole, deleteUser, ROLES } from '../services/user/api/userApi';
import { useAuth } from '../context/AuthContext';

export default function AdminUsersPage() {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllUsers();
      setUsers(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger la liste des utilisateurs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    setBusyId(userId);
    setError('');
    setFeedback('');
    try {
      const updated = await updateRole(userId, { role: newRole });
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setFeedback(`Rôle mis à jour vers ${newRole} pour ${updated.username}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour du rôle.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Supprimer l'utilisateur "${user.username}" ?`)) return;
    setBusyId(user.id);
    setError('');
    setFeedback('');
    try {
      await deleteUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setFeedback(`Utilisateur "${user.username}" supprimé.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la suppression de l’utilisateur.');
    } finally {
      setBusyId(null);
    }
  };

  const roleBadgeClass = (role) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'AGENCY':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-[#f0fdf4] text-[#15803d] border-green-200';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="agriloc-hero-bg rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold uppercase tracking-wide mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Administration AgriLoc</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Gestion des utilisateurs</h1>
          <p className="text-sm text-green-100 mt-1">
            Consultez les comptes inscrits, attribuez les rôles (USER, AGENCY, ADMIN) ou supprimez un utilisateur.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Feedback & Errors */}
      {feedback && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#f0fdf4] border border-green-200 text-[#15803d] text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Users Table Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#15803d]" />
            <h2 className="font-bold text-stone-900">Liste des utilisateurs</h2>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 text-xs font-semibold">
            {users.length} utilisateur{users.length > 1 ? 's' : ''}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-stone-500">Chargement des utilisateurs...</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-sm text-stone-500">Aucun utilisateur trouvé.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50/80 border-b border-stone-200/80 text-xs font-semibold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-6">Utilisateur</th>
                  <th className="py-3.5 px-6">Email</th>
                  <th className="py-3.5 px-6">Nom complet</th>
                  <th className="py-3.5 px-6">Rôle</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {users.map((user) => {
                  const isSelf = user.id === currentUser?.id;
                  return (
                    <tr key={user.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#f0fdf4] text-[#15803d] border border-green-200 font-bold text-xs flex items-center justify-center uppercase shrink-0">
                            {user.firstName?.[0] || user.username?.[0] || 'U'}
                          </div>
                          <div>
                            <p className="font-semibold text-stone-900">
                              {user.username}
                              {isSelf && (
                                <span className="ml-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                                  Vous
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-stone-400">ID #{user.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-stone-600">{user.email}</td>
                      <td className="py-4 px-6 text-stone-800 font-medium">
                        {user.firstName} {user.lastName}
                      </td>
                      <td className="py-4 px-6">
                        <select
                          value={user.role}
                          disabled={busyId === user.id}
                          onChange={(e) => handleRoleChange(user.id, e.target.value)}
                          aria-label={`Rôle de ${user.username}`}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border focus:outline-none focus:ring-2 focus:ring-[#15803d]/20 cursor-pointer ${roleBadgeClass(
                            user.role
                          )}`}
                        >
                          {ROLES.map((role) => (
                            <option key={role} value={role} className="bg-white text-stone-900">
                              {role}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleDelete(user)}
                          disabled={busyId === user.id || isSelf}
                          title={isSelf ? 'Vous ne pouvez pas supprimer votre propre compte' : 'Supprimer'}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Supprimer</span>
                        </button>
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
  );
}
