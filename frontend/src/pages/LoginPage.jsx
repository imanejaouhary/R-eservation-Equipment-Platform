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
    'w-full h-11 pl-10 pr-11 rounded-xl border border-gray-200 dark:border-[#26382E] bg-gray-50/60 dark:bg-[#19261E] text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:bg-white dark:focus:bg-[#131D17] focus:outline-none focus:border-[#1B6B3A] focus:ring-2 focus:ring-[#1B6B3A]/15 transition-all';

  return (
    <AuthShell
      badge="Welcome Back"
      headline="Pick up right where your fields left off."
      subtitle="Sign in to manage your upcoming machinery reservations, track payments, or list new agricultural equipment."
      topRightText="New to AgriLoc?"
      topRightLink="/register"
      topRightLabel="Create account"
    >
      <div className="max-w-md mx-auto">
        <div className="mb-7">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Sign in to AgriLoc
          </h2>
          <p className="text-sm text-gray-500 mt-1.5">
            Enter your credentials to access your account
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {needsVerification && (
          <div className="mb-5 p-4 rounded-2xl bg-[#EDF7F0] border border-emerald-200 dark:border-emerald-800/60 space-y-3">
            <div className="flex items-center gap-2 text-[#1B6B3A] font-semibold text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Enter the 6-digit verification code sent to your email</span>
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full h-12 rounded-xl border border-emerald-300 bg-white dark:bg-[#0B120E] text-gray-900 dark:text-white text-center font-mono text-2xl font-bold tracking-[0.4em] focus:outline-none focus:border-[#1B6B3A] focus:ring-2 focus:ring-[#1B6B3A]/20"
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
                className="h-10 px-3.5 border border-emerald-300 bg-white dark:bg-[#131D17] hover:bg-emerald-50 text-[#1B6B3A] text-xs font-semibold rounded-xl disabled:opacity-60 transition-colors cursor-pointer"
              >
                {resendLoading ? 'Sending...' : 'Resend'}
              </button>
            </div>

            {resendFeedback && (
              <p className="text-xs text-[#1B6B3A] font-medium">{resendFeedback}</p>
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
              className="block text-xs font-semibold text-gray-700 mb-1.5"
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
                placeholder="john.doe@agriloc.com"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-gray-700"
              >
                Password
              </label>
            </div>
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
                placeholder="••••••••"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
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
                className="h-4 w-4 accent-[#1B6B3A] border-gray-300 rounded"
              />
              <span className="text-gray-600 font-medium">Remember me</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#1B6B3A] hover:bg-[#15572F] active:scale-[0.99] text-white text-sm font-semibold rounded-xl disabled:opacity-60 flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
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
            <div className="flex-grow border-t border-gray-200" />
            <span className="shrink mx-3 text-xs font-medium text-gray-400 uppercase tracking-wider">
              or
            </span>
            <div className="flex-grow border-t border-gray-200" />
          </div>

          <button
            type="button"
            className="w-full h-11 flex items-center justify-center gap-2.5 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 10v4h6.4c-.3 2-2 4-6.4 4-3.6 0-6.5-2.9-6.5-6.5S8.4 5 12 5c1.8 0 3 .7 3.7 1.3l2.5-2.5C17.4 2.6 15 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.5 0 9.8-4 9.8-9.8 0-.7-.1-1.3-.2-1.9H12z"
              />
            </svg>
            Continue with Google
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <span>
            No account yet?{' '}
            <Link to="/register" className="text-[#1B6B3A] font-semibold hover:underline">
              Create one
            </Link>
          </span>
          <Link to="/admin" className="text-gray-400 hover:text-gray-600 transition-colors">
            Admin portal
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
