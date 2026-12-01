
import { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, AlertCircle, Eye, EyeOff, Tractor } from 'lucide-react';
import { loginUser, resendVerification } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../utils/roleRoutes';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendFeedback, setResendFeedback] = useState('');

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

      const role = data?.user?.role ?? data?.role;
      navigate(getDashboardPathForRole(role), { replace: true });
    } catch (err) {
      console.error('Login error:', err.response?.status, err.response?.data);

      if (err.response) {
        const backendMsg = err.response.data?.message;
        const status = err.response.status;

        if (status === 403) {
          setNeedsVerification(true);
        }

        setError(
          backendMsg ||
            (status === 401 || status === 400
              ? 'Invalid email or password'
              : 'Login failed.')
        );
      } else if (err.request) {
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

    if (!trimmed.includes('@')) {
      setResendFeedback(
        'Please enter your email address above to resend the verification link.'
      );
      return;
    }

    setResendLoading(true);
    setResendFeedback('');

    try {
      const res = await resendVerification(trimmed);
      setResendFeedback(res?.data?.message || 'Verification email sent.');
    } catch (err) {
      setResendFeedback(
        err?.response?.data?.message || 'Unable to resend verification email.'
      );
    } finally {
      setResendLoading(false);
    }
  };

  const inputClass =
    'w-full pl-10 pr-12 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 caret-[#1F6B3A] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 transition-all';

  const labelClass = 'block text-gray-700 text-xs font-semibold mb-1';

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="w-full max-w-7xl flex justify-between items-center py-4">
        <Link to="/" className="flex items-center shrink-0 group">
          <img
            src="/agriloc-logo.png"
            alt="AgriLoc"
            style={{
              height: 'auto',
              maxHeight: '40px',
              maxWidth: '150px',
              objectFit: 'contain',
            }}
            className="transition-opacity group-hover:opacity-85"
          />
        </Link>

        <Link
          to="/register"
          className="text-[#1B6A2E] hover:underline font-medium"
        >
          Create an account
        </Link>
      </header>

      {/* Hero */}
      <section className="w-full max-w-5xl bg-[#1B6A2E] rounded-2xl text-white p-8 mb-8 flex flex-col lg:flex-row items-center gap-8">
        <div className="flex-1">
          <h1 className="text-3xl font-display font-bold mb-4">
            Reserve the right machine, at the right time
          </h1>

          <ul className="space-y-2 text-sm">
            <li>3,200+ machines nearby</li>
            <li>4.8/5 farmer rating</li>
            <li>Insurance included on every booking</li>
          </ul>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-6 sm:p-8 w-full max-w-sm">
          <h2 className="font-display text-2xl font-extrabold text-gray-900 mb-2">
            Welcome back 👋
          </h2>

          <p className="text-gray-600 mb-4">
            Sign in to your account
          </p>

          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>

              {needsVerification && (
                <div className="pl-6">
                  <button
                    type="button"
                    disabled={resendLoading}
                    onClick={handleResend}
                    className="text-xs font-semibold text-[#1B6A2E] hover:underline disabled:opacity-60"
                  >
                    {resendLoading
                      ? 'Sending...'
                      : 'Resend verification email'}
                  </button>

                  {resendFeedback && (
                    <p className="mt-1 text-xs text-gray-700">
                      {resendFeedback}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <form
            key={location.key}
            onSubmit={handleSubmit}
            autoComplete="off"
            className="space-y-4"
            style={{ colorScheme: 'light' }}
          >
            <div>
              <label htmlFor="email" className={labelClass}>
                Email or username
              </label>

              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />

                <input
                  id="email"
                  type="text"
                  autoComplete="off"
                  readOnly
                  onFocus={(e) => e.target.removeAttribute('readonly')}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john.doe@agriloc.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>

              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  readOnly
                  onFocus={(e) => e.target.removeAttribute('readonly')}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={inputClass}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex items-center text-sm">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  className="form-checkbox h-4 w-4 text-[#1B6A2E] border-gray-300 rounded"
                />
                <span className="text-gray-700">Remember me</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1B6A2E] hover:bg-[#15572F] text-white font-semibold py-2.5 rounded-xl disabled:opacity-60 flex items-center justify-center gap-2 transition-shadow"
            >
              {loading && (
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  viewBox="0 0 24 24"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                </svg>
              )}

              Sign in →
            </button>

            <div className="flex items-center my-2">
              <hr className="flex-1 border-gray-300" />
              <span className="px-2 text-gray-500 text-sm">or</span>
              <hr className="flex-1 border-gray-300" />
            </div>

            <button
              type="button"
              className="w-full flex items-center justify-center gap-2 border border-[#1B6A2E] text-[#1B6A2E] py-2.5 rounded-xl hover:bg-[#EDF7F0] transition-colors"
            >
              {/* Placeholder Google icon */}
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 10v4h6.4c-.3 2-2 4-6.4 4-3.6 0-6.5-2.9-6.5-6.5S8.4 5 12 5c1.8 0 3 .7 3.7 1.3l2.5-2.5C17.4 2.6 15 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.5 0 9.8-4 9.8-9.8 0-.7-.1-1.3-.2-1.9H12z"
                />
              </svg>

              Continue with Google
            </button>

            <div className="mt-4 p-3 rounded-xl bg-[#FFF8E1] text-[#795548] text-sm border border-[#FFE082]">
              <p className="font-medium">
                Free cancellation up to 48h before pickup
              </p>
            </div>
          </form>

          <p className="mt-4 text-center text-sm text-gray-600">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="text-[#1B6A2E] hover:underline font-medium"
            >
              Create an account
            </Link>
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full max-w-7xl text-center text-xs text-gray-600 mt-8">
        © 2025 AgriLoc ·{' '}
        <Link to="#" className="hover:text-[#1B6A2E]">
          Help center
        </Link>{' '}
        ·{' '}
        <Link to="#" className="hover:text-[#1B6A2E]">
          Terms
        </Link>
      </footer>
    </div>
  );
}
