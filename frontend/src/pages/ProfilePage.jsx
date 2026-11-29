import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Save,
  CheckCircle2,
  AlertCircle,
  AtSign,
  Tractor,
  LogOut,
  Users,
  Hash,
  Shield,
  Loader2,
} from 'lucide-react';
import { getUserById, updateUser } from '../api/userApi';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  USER: 'Member',
  AGENCY: 'Agency',
  ADMIN: 'Administrator',
};

export default function ProfilePage() {
  const { currentUser, updateCurrentUser, logout } = useAuth();
  const navigate = useNavigate();

  const initialUser = currentUser?.user ?? currentUser;
  const [profile, setProfile] = useState(initialUser);
  const [firstName, setFirstName] = useState(initialUser?.firstName || '');
  const [lastName, setLastName] = useState(initialUser?.lastName || '');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const userId = initialUser?.id;
    if (!userId) return;

    let cancelled = false;
    setLoading(true);
    setLoadError('');

    getUserById(userId)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data ?? res;
        if (data && data.id) {
          setProfile(data);
          setFirstName(data.firstName || '');
          setLastName(data.lastName || '');
          updateCurrentUser(data);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err.response?.data?.message ||
            'Unable to load profile information.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialUser?.id]);

  const trimmedFirst = firstName.trim();
  const trimmedLast = lastName.trim();
  const hasChanges =
    trimmedFirst !== (profile?.firstName || '').trim() ||
    trimmedLast !== (profile?.lastName || '').trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!trimmedFirst || !trimmedLast) {
      setError('First name and last name cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateUser(profile.id, {
        username: profile.username,
        email: profile.email,
        firstName: trimmedFirst,
        lastName: trimmedLast,
      });
      const updated = res?.data ?? res;
      setProfile(updated);
      setFirstName(updated.firstName || trimmedFirst);
      setLastName(updated.lastName || trimmedLast);
      updateCurrentUser(updated);
      setMessage('Profile updated');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to update profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const role = profile?.role || 'USER';
  const roleLabel = ROLE_LABELS[role] || role;
  const roleBadgeClass =
    role === 'ADMIN' || role === 'AGENCY'
      ? 'bg-[#E5A93C] text-gray-900'
      : 'bg-white/20 text-white border border-white/25';

  const initials =
    `${profile?.firstName?.[0] || ''}${profile?.lastName?.[0] || ''}`.toUpperCase() ||
    profile?.username?.[0]?.toUpperCase() ||
    'U';

  const fullName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') ||
    profile?.username ||
    'User';

  const isMissingDetails =
    loading && (!profile?.firstName || !profile?.username || !profile?.email);

  const inputClass =
    'w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 caret-[#1B6A2E] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 transition-all';

  return (
    <div className="min-h-screen bg-[#F7F5EF] font-sans text-gray-900">
      {/* Header */}
      <header className="w-full max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link
          to="/profile"
          className="flex items-center gap-2.5 hover:opacity-85 transition-opacity"
        >
          <div className="w-9 h-9 bg-[#1B6A2E] rounded-xl flex items-center justify-center shadow-xs">
            <Tractor className="w-5 h-5 text-white" />
          </div>
          <span className="font-display text-[#1B6A2E] font-extrabold text-lg">
            AgriLoc
          </span>
        </Link>

        <span className="text-xs font-medium text-gray-500">
          Signed in as <strong className="text-gray-800">{roleLabel}</strong>
        </span>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-6 pb-10 space-y-6">
        {loadError && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Hero Banner */}
        <section className="bg-[#1B6A2E] rounded-[20px] p-6 sm:p-8 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-xl font-extrabold text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                MY AGRILOC SPACE
              </p>
              <div className="flex flex-wrap items-center gap-2.5 mt-1">
                {isMissingDetails ? (
                  <div className="h-7 w-44 bg-white/20 rounded-lg animate-pulse" />
                ) : (
                  <h1 className="text-[22px] sm:text-2xl font-extrabold tracking-tight text-white truncate">
                    {fullName}
                  </h1>
                )}
                <span
                  className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold ${roleBadgeClass}`}
                >
                  {roleLabel}
                </span>
              </div>
              {isMissingDetails ? (
                <div className="h-4 w-56 bg-white/20 rounded mt-2 animate-pulse" />
              ) : (
                <p className="text-sm text-white/80 mt-1 truncate">
                  {profile?.username ? `@${profile.username}` : ''}{' '}
                  {profile?.username && profile?.email ? '· ' : ''}
                  {profile?.email || ''}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-white text-[#1B6A2E] hover:bg-green-50 transition-colors shadow-xs"
            >
              <Tractor className="w-4 h-4" />
              Browse equipment
            </Link>
            {role === 'ADMIN' && (
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#E5A93C] text-gray-900 hover:bg-[#d89b2d] transition-colors shadow-xs"
              >
                <Users className="w-4 h-4" />
                Manage users
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-white/70 text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </section>

        {/* 2-Column Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* Left: Account Information */}
          <div className="bg-white rounded-2xl border border-gray-200/90 p-6 shadow-2xs space-y-4">
            <h2 className="text-xs font-semibold text-gray-800">
              Account information
            </h2>

            {isMissingDetails ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-10 bg-gray-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-4 pt-1">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#EDF7F0] text-[#1B6A2E] flex items-center justify-center shrink-0">
                    <AtSign className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">Username</p>
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {profile?.username || '—'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#EDF7F0] text-[#1B6A2E] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {profile?.email || '—'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#EDF7F0] text-[#1B6A2E] flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">Role</p>
                    <p className="text-sm font-bold text-gray-900">{roleLabel}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#EDF7F0] text-[#1B6A2E] flex items-center justify-center shrink-0">
                    <Hash className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">ID</p>
                    <p className="text-sm font-bold text-gray-900">
                      #{profile?.id ?? '—'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Edit Profile Form */}
          <div className="md:col-span-2 bg-white rounded-2xl border border-gray-200/90 p-6 sm:p-7 shadow-2xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Edit my information
                </h2>
                <p className="text-sm text-gray-500">
                  Update your first name and last name.
                </p>
              </div>
              {loading && (
                <span className="text-xs text-gray-400">Syncing...</span>
              )}
            </div>

            {message && (
              <div className="mb-5 flex items-center gap-2.5 p-3.5 rounded-xl bg-[#EDF7F0] border border-green-200 text-[#1B6A2E] text-sm font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            {error && (
              <div className="mb-5 flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="space-y-4"
              style={{ colorScheme: 'light' }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="firstName"
                    className="block text-xs font-semibold text-gray-800 mb-1.5"
                  >
                    First name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="firstName"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First name"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="lastName"
                    className="block text-xs font-semibold text-gray-800 mb-1.5"
                  >
                    Last name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="lastName"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last name"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={!hasChanges || saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B6A2E] hover:bg-[#15572F] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
