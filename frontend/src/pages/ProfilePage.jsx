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
  LayoutDashboard,
  Lock,
  Building2,
} from 'lucide-react';
import Layout from '../components/Layout';
import AgencyProfileSection from '../components/AgencyProfileSection';
import { getUserById, updateUser } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS, getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes';

export default function ProfilePage() {
  const { currentUser, updateCurrentUser, logout } = useAuth();
  const navigate = useNavigate();

  const initialUser = currentUser?.user ?? currentUser;
  const [profile, setProfile] = useState(initialUser);
  const [firstName, setFirstName] = useState(initialUser?.firstName || '');
  const [lastName, setLastName] = useState(initialUser?.lastName || '');
  const [username, setUsername] = useState(initialUser?.username || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
          setUsername(data.username || '');
          updateCurrentUser(data);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err.response?.data?.message || 'Unable to load profile information.'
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
  const trimmedUsername = username.trim();
  const hasPasswordChange = newPassword.length > 0 || confirmPassword.length > 0;
  const hasChanges =
    trimmedFirst !== (profile?.firstName || '').trim() ||
    trimmedLast !== (profile?.lastName || '').trim() ||
    trimmedUsername !== (profile?.username || '').trim() ||
    hasPasswordChange;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!trimmedFirst || !trimmedLast || !trimmedUsername) {
      setError('First name, last name, and username cannot be empty.');
      return;
    }

    if (hasPasswordChange) {
      if (newPassword.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('Password confirmation does not match.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        username: trimmedUsername,
        email: profile.email,
        firstName: trimmedFirst,
        lastName: trimmedLast,
      };
      if (hasPasswordChange) {
        payload.password = newPassword;
      }

      const res = await updateUser(profile.id, payload);
      const updated = res?.data ?? res;
      setProfile(updated);
      setFirstName(updated.firstName || trimmedFirst);
      setLastName(updated.lastName || trimmedLast);
      setUsername(updated.username || trimmedUsername);
      setNewPassword('');
      setConfirmPassword('');
      updateCurrentUser(updated);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const role = normalizeRole(profile?.role);
  const roleLabel = ROLE_LABELS[role] || role;
  const dashboardPath = getDashboardPathForRole(role);
  const isVerified = profile?.emailVerified === true || profile?.verified === true;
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
    <Layout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6 font-sans text-gray-900">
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
                {role === 'AGENCY' ? 'AGRILOC ENTERPRISE PROFILE' : 'MY AGRILOC SPACE'}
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
              to={dashboardPath}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-white text-[#1B6A2E] hover:bg-green-50 transition-colors shadow-xs"
            >
              <LayoutDashboard className="w-4 h-4" />
              My dashboard
            </Link>
            {role === 'AGENCY' && (
              <Link
                to="/equipments/manage"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#E5A93C] text-gray-900 hover:bg-[#d89b2d] transition-colors shadow-xs"
              >
                <Building2 className="w-4 h-4" />
                Manage fleet
              </Link>
            )}
            {role === 'ADMIN' && (
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#E5A93C] text-gray-900 hover:bg-[#d89b2d] transition-colors shadow-xs"
              >
                <Users className="w-4 h-4" />
                Manage users
              </Link>
            )}
            {role === 'USER' && (
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#E5A93C] text-gray-900 hover:bg-[#d89b2d] transition-colors shadow-xs"
              >
                <Tractor className="w-4 h-4" />
                Browse equipment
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

        {/* Profil professionnel complet pour le rôle AGENCY */}
        {role === 'AGENCY' && profile?.id && (
          <AgencyProfileSection userId={profile.id} accountProfile={profile} />
        )}

        {/* 2-Column Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* Left: Account Information */}
          <div className="bg-white rounded-2xl border border-gray-200/90 p-6 shadow-2xs space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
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
                    {isVerified && (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EDF7F0] text-[#1B6A2E]">
                        <CheckCircle2 className="w-3 h-3" />
                        Verified
                      </span>
                    )}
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
                  {role === 'AGENCY' ? 'Account representative details' : 'Edit my information'}
                </h2>
                <p className="text-sm text-gray-500">
                  Update your personal details or optionally change your password.
                </p>
              </div>
              {loading && <span className="text-xs text-gray-400">Syncing...</span>}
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

              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-semibold text-gray-800 mb-1.5"
                >
                  Username
                </label>
                <div className="relative">
                  <AtSign className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100">
                <p className="text-xs font-semibold text-gray-700 mb-3">
                  Change password (optional)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="newPassword"
                      className="block text-xs font-semibold text-gray-800 mb-1.5"
                    >
                      New password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="newPassword"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Leave blank to keep current"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="block text-xs font-semibold text-gray-800 mb-1.5"
                    >
                      Confirm new password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="confirmPassword"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat new password"
                        className={inputClass}
                      />
                    </div>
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
      </div>
    </Layout>
  );
}
