import { useState, useEffect } from 'react';
import { User, Mail, ShieldCheck, Save, CheckCircle2, AlertCircle, AtSign } from 'lucide-react';
import { getUserById, updateUser } from '../services/user/userApi';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { currentUser, updateCurrentUser } = useAuth();
  const [firstName, setFirstName] = useState(currentUser?.firstName || '');
  const [lastName, setLastName] = useState(currentUser?.lastName || '');
  const [profile, setProfile] = useState(currentUser);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentUser?.id) return;
    let cancelled = false;
    setLoading(true);
    getUserById(currentUser.id)
      .then((data) => {
        if (!cancelled) {
          setProfile(data);
          setFirstName(data.firstName || '');
          setLastName(data.lastName || '');
          updateCurrentUser(data);
        }
      })
      .catch(() => {
        // Keep cached currentUser if backend fetch fails
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);

    try {
      const updated = await updateUser(profile.id, {
        username: profile.username,
        email: profile.email,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      setProfile(updated);
      updateCurrentUser(updated);
      setMessage('Votre profil a été mis à jour avec succès.');
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour du profil.');
    } finally {
      setSaving(false);
    }
  };

  const roleBadgeStyle = {
    ADMIN: 'bg-amber-100 text-amber-800 border-amber-200',
    AGENCY: 'bg-blue-50 text-blue-700 border-blue-200',
    USER: 'bg-[#f0fdf4] text-[#15803d] border-green-200',
  }[profile?.role] || 'bg-stone-100 text-stone-700 border-stone-200';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* AgriLoc Hero Banner */}
      <div className="agriloc-hero-bg rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-2xl font-extrabold uppercase shrink-0">
            {profile?.firstName?.[0] || profile?.username?.[0] || 'U'}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-green-100">Mon Espace AgriLoc</p>
            <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
              {profile?.firstName} {profile?.lastName}
            </h1>
            <p className="text-sm text-green-100">@{profile?.username}</p>
          </div>
        </div>
        <span className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border ${roleBadgeStyle}`}>
          <ShieldCheck className="w-3.5 h-3.5" />
          {profile?.role}
        </span>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Account Summary Card */}
        <div className="bg-white rounded-2xl border border-stone-200/90 p-6 shadow-sm space-y-4 h-fit">
          <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500">Informations du compte</h2>
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 rounded-lg bg-[#f0fdf4] text-[#15803d] flex items-center justify-center shrink-0">
                <AtSign className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-stone-500">Nom d&apos;utilisateur</p>
                <p className="font-semibold text-stone-900 truncate">{profile?.username}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 rounded-lg bg-[#f0fdf4] text-[#15803d] flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-stone-500">Email</p>
                <p className="font-semibold text-stone-900 truncate">{profile?.email}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Profile Form Card */}
        <div className="md:col-span-2 bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-7 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-stone-900">Modifier mes informations</h2>
              <p className="text-sm text-stone-500">Mettez à jour votre prénom et votre nom de famille.</p>
            </div>
            {loading && <span className="text-xs text-stone-400">Synchronisation...</span>}
          </div>

          {message && (
            <div className="mb-5 flex items-center gap-2.5 p-3.5 rounded-xl bg-[#f0fdf4] border border-green-200 text-[#15803d] text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="mb-5 flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Prénom
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="firstName"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 text-sm text-stone-900 focus:outline-none focus:bg-white focus:border-[#15803d] focus:ring-2 focus:ring-[#15803d]/15 transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="lastName" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Nom
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="lastName"
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 text-sm text-stone-900 focus:outline-none focus:bg-white focus:border-[#15803d] focus:ring-2 focus:ring-[#15803d]/15 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
