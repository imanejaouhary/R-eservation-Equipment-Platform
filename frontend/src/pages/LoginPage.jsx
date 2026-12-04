import { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, AlertCircle, Eye, EyeOff, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { loginUser, resendVerification, verifyEmailCode } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../utils/roleRoutes';
import AuthShell from '../components/AuthShell';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendFeedback, setResendFeedback] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);

  const { currentUser, isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setEmail('');
    setPassword('');
    setShowPassword(false);
  }, [location.key]);

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathForRole(currentUser.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsVerification(false);
    setResendFeedback('');
    setLoading(true);

    try {
      const response = await loginUser({
        username: email.trim(),
        password,
      });

      const data = response?.data ?? response;
      login(data);
      toast.success('Signed in successfully!');

      const role = data?.user?.role ?? data?.role;
      navigate(getDashboardPathForRole(role), { replace: true });
    } catch (err) {
      if (err.response) {
        const backendMsg = err.response.data?.message;
        const status = err.response.status;

        if (status === 403) {
          setNeedsVerification(true);
          toast.warning('Please verify your email address before signing in.');
        } else {
          toast.error(backendMsg || 'Invalid email or password');
        }

        setError(
          backendMsg ||
            (status === 401 || status === 400
              ? 'Invalid email or password'
              : 'Login failed.')
        );
      } else if (err.request) {
        toast.error('Unable to reach the server');
        setError('Unable to reach the server');
      } else {
        setError('Login failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error('Please enter your email or username above first.');
      return;
    }

    setResendLoading(true);
    setResendFeedback('');
    try {
      const res = await resendVerification(trimmed);
      const msg = res?.data?.message || 'Verification code sent to your email!';
      setResendFeedback(msg);
      toast.success(msg);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to resend verification code.';
      setResendFeedback(msg);
      toast.error(msg);
    } finally {
      setResendLoading(false);
    }
  };

  const handleVerifyAndLogin = async () => {
    const trimmed = email.trim();
    if (!trimmed || otpCode.trim().length < 6) {
      toast.error('Please enter the 6-digit verification code.');
      return;
    }

    setVerifyingCode(true);
    setError('');
    try {
      await verifyEmailCode({ email: trimmed, code: otpCode.trim() });
      toast.success('Email verified! Signing you in...');

      const response = await loginUser({
        username: trimmed,
        password,
      });
      const data = response?.data ?? response;
      login(data);
      const role = data?.user?.role ?? data?.role;
      navigate(getDashboardPathForRole(role), { replace: true });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Invalid or expired verification code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setVerifyingCode(false);
    }
  };

  const inputClass =
    'w-full h-11 pl-10 pr-11 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-sm text-gray-900 dark:text-white placeholder:text-gray-400 shadow-2xs focus:outline-none focus:border-[#1B6B3A] focus:ring-4 focus:ring-[#1B6B3A]/10 transition-all';

  return (
    <AuthShell
      headline="Reserve the right machine, right when your fields need it."
      topRightText="New to AgriLoc?"
      topRightLink="/register"
      topRightLabel="Create account"
    >
      <div>
        <div className="mb-7">
          <h2 className="font-display text-2xl sm:text-[28px] font-extrabold text-gray-900 dark:text-white tracking-tight">
            Welcome back
          </h2>
          <p className="text-[13px] text-gray-500 dark:text-gray-400 mt-1.5">
            Sign in to manage your bookings and equipment fleet.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200/80 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {needsVerification && (
          <div className="mb-5 p-4 rounded-2xl bg-[#EDF7F0] dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-3">
            <div className="flex items-center gap-2 text-[#1B6B3A] dark:text-emerald-400 font-semibold text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Enter the 6-digit code sent to your email</span>
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full h-12 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-[#090F0B] text-gray-900 dark:text-white text-center font-mono text-2xl font-bold tracking-[0.4em] focus:outline-none focus:border-[#1B6B3A] focus:ring-4 focus:ring-[#1B6B3A]/15"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={verifyingCode || otpCode.length < 6}
                onClick={handleVerifyAndLogin}
                className="flex-1 h-10 bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {verifyingCode ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Verify &amp; Sign in
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={resendLoading}
                onClick={handleResend}
                className="h-10 px-3.5 border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-transparent hover:bg-emerald-50 text-[#1B6B3A] dark:text-emerald-400 text-xs font-semibold rounded-xl disabled:opacity-60 transition-colors cursor-pointer"
              >
                {resendLoading ? 'Sending...' : 'Resend'}
              </button>
            </div>

            {resendFeedback && (
              <p className="text-xs text-[#1B6B3A] dark:text-emerald-400 font-medium">
                {resendFeedback}
              </p>
            )}
          </div>
        )}

        <form
          key={location.key}
          onSubmit={handleSubmit}
          autoComplete="on"
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Email or username
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="email"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-0.5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="h-3.5 w-3.5 accent-[#1B6B3A] border-gray-300 rounded"
              />
              <span className="text-gray-600 dark:text-gray-400">Remember me for 30 days</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#1B6B3A] hover:bg-[#15572F] active:scale-[0.99] text-white text-sm font-semibold rounded-xl disabled:opacity-60 flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in
                <ArrowRight size={16} />
              </>
            )}
          </button>

          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-gray-200 dark:border-white/10" />
            <span className="shrink mx-3 text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              or continue with
            </span>
            <div className="flex-grow border-t border-gray-200 dark:border-white/10" />
          </div>

          <button
            type="button"
            className="w-full h-11 flex items-center justify-center gap-2.5 border border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:bg-gray-50 dark:hover:bg-white/[0.06] text-gray-700 dark:text-gray-200 text-xs sm:text-sm font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 10v4h6.4c-.3 2-2 4-6.4 4-3.6 0-6.5-2.9-6.5-6.5S8.4 5 12 5c1.8 0 3 .7 3.7 1.3l2.5-2.5C17.4 2.6 15 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.5 0 9.8-4 9.8-9.8 0-.7-.1-1.3-.2-1.9H12z"
              />
            </svg>
            Google
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-gray-500 dark:text-gray-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-[#1B6B3A] dark:text-emerald-400 font-semibold hover:underline">
            Sign up for free
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
