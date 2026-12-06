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
  Shield,
  Loader2,
  LayoutDashboard,
  Lock,
  Building2,
  Eye,
  EyeOff,
  RotateCcw,
  XCircle,
  CreditCard,
  Camera,
  Clock,
  Phone,
  MapPin,
} from 'lucide-react';
import Layout from '../components/Layout';
import AgencyProfileSection from '../components/AgencyProfileSection';
import PaymentSettingsSection from '../components/PaymentSettingsSection';
import { getUserById, updateUser, checkUsernameAvailability } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS, getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes';

export default function ProfilePage() {
  const { currentUser, updateCurrentUser, logout } = useAuth();
  const navigate = useNavigate();

  const initialUser = currentUser?.user ?? currentUser;
  const [profile, setProfile] = useState(initialUser);
  const [activeTab, setActiveTab] = useState('general');

  // Personal info state
  const [firstName, setFirstName] = useState(initialUser?.firstName || '');
  const [lastName, setLastName] = useState(initialUser?.lastName || '');
  const [username, setUsername] = useState(initialUser?.username || '');
  const [phone, setPhone] = useState(initialUser?.phone || '');
  const [address, setAddress] = useState(initialUser?.address || '');
  const [avatarUrl, setAvatarUrl] = useState(() => {
    try {
      return localStorage.getItem(`agriloc-avatar-${initialUser?.id || 'guest'}`) || '';
    } catch {
      return '';
    }
  });
  const [usernameStatus, setUsernameStatus] = useState('idle'); // idle | checking | available | taken | invalid
  const [usernameHint, setUsernameHint] = useState('');

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Status state
  const [loading, setLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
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
          setPhone(data.phone || '');
          setAddress(data.address || '');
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
  const trimmedPhone = phone.trim();
  const trimmedAddress = address.trim();

  // Live debounced username availability check (Instagram-style)
  useEffect(() => {
    const currentHandle = (profile?.username || '').trim();
    if (!trimmedUsername || trimmedUsername.toLowerCase() === currentHandle.toLowerCase()) {
      setUsernameStatus('idle');
      setUsernameHint('');
      return;
    }

    if (trimmedUsername.length < 3 || !/^[a-zA-Z0-9._-]+$/.test(trimmedUsername)) {
      setUsernameStatus('invalid');
      setUsernameHint('Min 3 characters. Use only letters, numbers, ".", "_" or "-".');
      return;
    }

    setUsernameStatus('checking');
    setUsernameHint('Checking availability...');

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await checkUsernameAvailability(trimmedUsername, profile?.id, {
          signal: controller.signal,
        });
        const data = res?.data ?? res;
        if (data?.available) {
          setUsernameStatus('available');
          setUsernameHint(`@${trimmedUsername} is available`);
        } else {
          setUsernameStatus('taken');
          setUsernameHint(`@${trimmedUsername} is already taken`);
        }
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        setUsernameStatus('idle');
        setUsernameHint('');
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedUsername, profile?.username, profile?.id]);

  const hasProfileChanges =
    trimmedFirst !== (profile?.firstName || '').trim() ||
    trimmedLast !== (profile?.lastName || '').trim() ||
    trimmedUsername !== (profile?.username || '').trim() ||
    trimmedPhone !== (profile?.phone || '').trim() ||
    trimmedAddress !== (profile?.address || '').trim();

  const handleResetProfile = () => {
    setFirstName(profile?.firstName || '');
    setLastName(profile?.lastName || '');
    setUsername(profile?.username || '');
    setPhone(profile?.phone || '');
    setAddress(profile?.address || '');
    setProfileMessage('');
    setProfileError('');
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMessage('');
    setProfileError('');

    if (!trimmedFirst || !trimmedLast || !trimmedUsername) {
      setProfileError('First name, last name, and username cannot be empty.');
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        username: trimmedUsername,
        email: profile.email,
        firstName: trimmedFirst,
        lastName: trimmedLast,
        phone: trimmedPhone,
        address: trimmedAddress,
      };
      const res = await updateUser(profile.id, payload);
      const updated = res?.data ?? res;
      setProfile(updated);
      setFirstName(updated.firstName || trimmedFirst);
      setLastName(updated.lastName || trimmedLast);
      setUsername(updated.username || trimmedUsername);
      setPhone(updated.phone ?? trimmedPhone);
      setAddress(updated.address ?? trimmedAddress);
      updateCurrentUser(updated);
      setProfileMessage('Personal information updated.');
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMessage('');
    setPasswordError('');

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Password confirmation does not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const payload = {
        username: (profile?.username || trimmedUsername).trim(),
        email: profile.email,
        firstName: (profile?.firstName || trimmedFirst).trim(),
        lastName: (profile?.lastName || trimmedLast).trim(),
        password: newPassword,
      };
      const res = await updateUser(profile.id, payload);
      const updated = res?.data ?? res;
      setProfile(updated);
      updateCurrentUser(updated);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage('Password updated successfully.');
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const key = `agriloc-avatar-${profile?.id || initialUser?.id || 'guest'}`;
        setAvatarUrl(reader.result);
        try {
          localStorage.setItem(key, reader.result);
          window.dispatchEvent(new Event('agriloc-avatar-updated'));
        } catch {
          // ignore storage quota errors
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    const key = `agriloc-avatar-${profile?.id || initialUser?.id || 'guest'}`;
    setAvatarUrl('');
    try {
      localStorage.removeItem(key);
      window.dispatchEvent(new Event('agriloc-avatar-updated'));
    } catch {
      // ignore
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
  const agencyVerificationStatus =
    profile?.agencyProfile?.verificationStatus ||
    profile?.agencyVerificationStatus ||
    currentUser?.agencyVerificationStatus ||
    'PENDING';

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
    'w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D110E] text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:border-[#1B6B3A] dark:focus:border-emerald-500 focus:ring-2 focus:ring-[#1B6B3A]/15 transition-colors';

  const navTabs = [
    { id: 'general', label: 'General', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    ...(role !== 'ADMIN'
      ? [{ id: 'payment', label: 'Payment', icon: CreditCard }]
      : []),
    ...(role === 'AGENCY'
      ? [{ id: 'agency', label: 'Agency profile', icon: Building2 }]
      : []),
  ];

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Top Page Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Account settings
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Manage your personal details, password, and account preferences.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Dashboard
            </Link>

            {role === 'AGENCY' && (
              <Link
                to="/equipments/manage"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors"
              >
                <Building2 className="w-3.5 h-3.5" />
                Manage fleet
              </Link>
            )}

            {role === 'ADMIN' && (
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                Manage users
              </Link>
            )}

            {role === 'USER' && (
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors"
              >
                <Tractor className="w-3.5 h-3.5" />
                Explore machines
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-red-200 dark:border-red-500/25 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </header>

        {loadError && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Main Settings Shell: Sidebar + Content */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Sidebar */}
          <aside className="w-full lg:w-72 shrink-0 space-y-4">
            {/* Compact Identity Summary */}
            <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] p-5">
              {isMissingDetails ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-gray-100 dark:bg-white/10 animate-pulse" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-28 bg-gray-100 dark:bg-white/10 rounded animate-pulse" />
                      <div className="h-3 w-20 bg-gray-100 dark:bg-white/10 rounded animate-pulse" />
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3.5">
                    <div className="relative group shrink-0">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={fullName}
                          className="w-14 h-14 rounded-lg object-cover border border-gray-200 dark:border-white/15"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-[#16532D] text-white flex items-center justify-center text-base font-bold">
                          {initials}
                        </div>
                      )}
                      <label
                        title="Change profile photo"
                        className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-md bg-white dark:bg-[#1A241E] border border-gray-200 dark:border-white/20 text-gray-700 dark:text-gray-200 flex items-center justify-center shadow-xs hover:bg-gray-50 dark:hover:bg-white/10 cursor-pointer transition-colors"
                      >
                        <Camera className="w-3 h-3" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-gray-900 dark:text-white truncate">
                        {fullName}
                      </h2>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        @{profile?.username || '—'}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-[#1B6B3A] dark:text-emerald-400 border border-emerald-500/20">
                          <Shield className="w-3 h-3" />
                          {roleLabel}
                        </span>
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={handleRemoveAvatar}
                            className="text-[11px] text-gray-400 hover:text-red-500 cursor-pointer"
                          >
                            Remove photo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <dl className="mt-4 pt-4 border-t border-gray-100 dark:border-white/10 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-gray-500 dark:text-gray-400 shrink-0">Email</dt>
                      <dd className="text-right text-gray-900 dark:text-gray-200 font-medium break-all">
                        {profile?.email || '—'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-gray-500 dark:text-gray-400">Status</dt>
                      <dd>
                        {role === 'AGENCY' ? (
                          agencyVerificationStatus === 'VERIFIED' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Verified
                            </span>
                          ) : agencyVerificationStatus === 'SUSPENDED' ? (
                            <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-medium">
                              <AlertCircle className="w-3.5 h-3.5" />
                              Suspended
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                              <Clock className="w-3.5 h-3.5" />
                              Pending approval
                            </span>
                          )
                        ) : isVerified ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Verified
                          </span>
                        ) : (
                          <span className="text-gray-600 dark:text-gray-300 font-medium">
                            Active
                          </span>
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-gray-500 dark:text-gray-400">Account ID</dt>
                      <dd className="font-mono text-gray-700 dark:text-gray-300">
                        #{profile?.id ?? '—'}
                      </dd>
                    </div>
                  </dl>
                </>
              )}
            </div>

            {/* Settings Navigation */}
            <nav
              aria-label="Profile sections"
              className="flex lg:flex-col gap-1 overflow-x-auto rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] p-1.5"
            >
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#16532D] text-white'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Content Panel */}
          <div className="flex-1 min-w-0 w-full space-y-6">
            {activeTab === 'general' && (
              <section className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] overflow-hidden">
                <div className="px-6 py-5 border-b border-gray-100 dark:border-white/10 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">
                      {role === 'AGENCY' ? 'Representative details' : 'Personal information'}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Update your name and handle used across bookings and receipts.
                    </p>
                  </div>
                  {loading && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Syncing
                    </span>
                  )}
                </div>

                <form onSubmit={handleProfileSubmit}>
                  <div className="p-6 space-y-5">
                    {profileMessage && (
                      <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{profileMessage}</span>
                      </div>
                    )}

                    {profileError && (
                      <div className="flex items-center gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-300 text-xs font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{profileError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="firstName"
                          className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                          First name
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                          className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                          Last name
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                        className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                      >
                        Username
                      </label>
                      <div className="relative">
                        <AtSign className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="username"
                          type="text"
                          required
                          spellCheck={false}
                          autoComplete="off"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Username"
                          className={`${inputClass} pr-10 ${
                            usernameStatus === 'available'
                              ? 'border-emerald-500 dark:border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20'
                              : usernameStatus === 'taken' || usernameStatus === 'invalid'
                                ? 'border-red-500 dark:border-red-500 focus:border-red-500 focus:ring-red-500/20'
                                : ''
                          }`}
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                          {usernameStatus === 'checking' && (
                            <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
                          )}
                          {usernameStatus === 'available' && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          )}
                          {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                            <XCircle className="w-4 h-4 text-red-500" />
                          )}
                        </div>
                      </div>
                      {usernameHint && (
                        <p
                          className={`text-[11px] mt-1.5 font-medium ${
                            usernameStatus === 'available'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : usernameStatus === 'taken' || usernameStatus === 'invalid'
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-gray-400 dark:text-gray-500'
                          }`}
                        >
                          {usernameHint}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                      >
                        Email address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="email"
                          type="email"
                          disabled
                          value={profile?.email || ''}
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] text-sm text-gray-500 dark:text-gray-400 cursor-not-allowed"
                        />
                      </div>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1.5">
                        Your email is linked to your account sign-in and cannot be changed here.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="phone"
                          className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                          Phone number
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+212 6 00 00 00 00"
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="address"
                          className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                          Address
                        </label>
                        <div className="relative">
                          <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="address"
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="City, street or farm address"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-3.5 border-t border-gray-100 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.02] flex items-center justify-end gap-2.5">
                    {hasProfileChanges && (
                      <button
                        type="button"
                        onClick={handleResetProfile}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={
                        !hasProfileChanges ||
                        savingProfile ||
                        usernameStatus === 'checking' ||
                        usernameStatus === 'taken' ||
                        usernameStatus === 'invalid'
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#16532D] hover:bg-[#124425] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {savingProfile ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      Save changes
                    </button>
                  </div>
                </form>
              </section>
            )}

            {activeTab === 'security' && (
              <section className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] overflow-hidden">
                <div className="px-6 py-5 border-b border-gray-100 dark:border-white/10">
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Password & security
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Choose a strong password with at least 6 characters.
                  </p>
                </div>

                <form onSubmit={handlePasswordSubmit}>
                  <div className="p-6 space-y-5">
                    {passwordMessage && (
                      <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{passwordMessage}</span>
                      </div>
                    )}

                    {passwordError && (
                      <div className="flex items-center gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-300 text-xs font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{passwordError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="newPassword"
                          className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                          New password
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="newPassword"
                            type={showNewPassword ? 'text' : 'password'}
                            required
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            className={`${inputClass} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                            aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                          >
                            {showNewPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="confirmPassword"
                          className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                          Confirm new password
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="confirmPassword"
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repeat new password"
                            className={`${inputClass} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                            aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-3.5 border-t border-gray-100 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.02] flex justify-end">
                    <button
                      type="submit"
                      disabled={!newPassword || !confirmPassword || savingPassword}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#16532D] hover:bg-[#124425] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {savingPassword ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      Update password
                    </button>
                  </div>
                </form>
              </section>
            )}

            {activeTab === 'payment' && role !== 'ADMIN' && (
              <PaymentSettingsSection userId={profile?.id} fullName={fullName} />
            )}

            {activeTab === 'agency' && role === 'AGENCY' && profile?.id && (
              <AgencyProfileSection userId={profile.id} accountProfile={profile} />
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
