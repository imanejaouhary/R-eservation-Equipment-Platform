import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Building2, AlertCircle, CheckCircle2, Eye, EyeOff, Check, Circle, ShieldCheck } from 'lucide-react';
import { registerUser } from '../api/userApi';
import { useAuth } from '../context/AuthContext';

// Fine‑grained components for performance
const StrengthBar = memo(({ strength }) => (
  <div className="mt-2 flex items-center gap-4">
    <div className="flex-1 flex gap-1 h-1 rounded overflow-hidden">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className={`flex-1 ${i <= strength ? (i === 1 ? 'bg-red-500' : i === 2 ? 'bg-orange-500' : i === 3 ? 'bg-yellow-500' : 'bg-green-500') : 'bg-gray-300'}`}
        />
      ))}
    </div>
    <span className="text-xs font-medium text-gray-800">
      {['Weak', 'Fair', 'Good', 'Strong'][strength - 1] || 'Weak'}
    </span>
  </div>
));

export default function RegisterPage() {
  // ---- state ----
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    firstName: '',
    lastName: '',
    password: '',
    confirmPassword: '',
    role: 'USER',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showCriteria, setShowCriteria] = useState(false);

  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  // ---- password strength (debounced) ----
  const passwordStrength = useCallback((pwd) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score; // 0‑4
  }, []);

  const [strength, setStrength] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setStrength(passwordStrength(formData.password)), 150);
    return () => clearTimeout(t);
  }, [formData.password, passwordStrength]);

  const criteria = useMemo(
    () => [
      { label: '8 characters minimum', test: (pwd) => pwd.length >= 8 },
      { label: '1 uppercase letter', test: (pwd) => /[A-Z]/.test(pwd) },
      { label: '1 number', test: (pwd) => /\d/.test(pwd) },
    ],
    [],
  );

  const strengthColor = useCallback((lvl) => {
    if (lvl <= 1) return 'bg-red-500';
    if (lvl === 2) return 'bg-orange-500';
    return 'bg-green-500';
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setError('');
      setSuccess('');
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      setLoading(true);
      try {
        await registerUser({
          username: formData.username.trim(),
          email: formData.email.trim(),
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          password: formData.password,
          role: formData.role,
        });
        setSuccess('Account created successfully! Redirecting to sign in...');
        setTimeout(() => navigate('/login'), 1200);
      } catch (err) {
        const msg = err.response?.data?.message || 'Registration failed. Please check that the username and email are available.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [formData, navigate],
  );

  const inputClass = 'w-full h-10 pl-10 pr-2 rounded-md border border-gray-300 bg-white text-gray-900 caret-[#1F6B3A] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 transition-all';
  const labelClass = 'text-gray-800 text-xs font-medium mb-1';

  if (currentUser) {
    return (
      <Navigate
        to={currentUser.role === 'ADMIN' ? '/admin/users' : '/profile'}
        replace
      />
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F7F5EF] flex flex-col" style={{ minHeight: '100dvh' }}>
      {/* Header – compact */}
      <header className="flex justify-between items-center px-4 py-2 h-14 max-w-7xl mx-auto w-full">
        <div className="flex-1">
          <Link to="/" className="inline-flex items-center shrink-0 group">
            <img
              src="/agriloc-logo.png"
              alt="AgriLoc"
              style={{ height: 'auto', maxHeight: '40px', maxWidth: '150px', objectFit: 'contain' }}
              className="transition-opacity group-hover:opacity-85"
            />
          </Link>
        </div>
        <Link to="/login" className="text-[#1B6A2E] hover:underline font-medium">Sign in</Link>
      </header>

      {/* Main area */}
      <section className="flex-1 flex flex-col lg:flex-row items-stretch max-w-5xl mx-auto my-4 p-4 lg:p-6 bg-[#1B6A2E] rounded-2xl text-white">
        {/* Hero */}
        <div className="flex-1 flex flex-col justify-center p-4 lg:p-6">
          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#E5A93C] text-xs font-semibold tracking-wide uppercase mb-2" style={{ width: 'fit-content' }}>
            SIGN UP
          </div>
          <h1 className="text-3xl font-display font-bold mb-2">Join the AgriLoc platform</h1>
          <p className="text-lg opacity-90 mb-4">Rent agricultural equipment from neighbors and trusted partners.</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            <div className="bg-[#1B6A2E] rounded-xl p-2 text-left">
              <p className="text-xl font-bold text-[#E5A93C]">3,200+</p>
              <p className="text-sm text-white">machines nearby</p>
            </div>
            <div className="bg-[#1B6A2E] rounded-xl p-2 text-left">
              <p className="text-xl font-bold text-[#E5A93C]">4.8/5</p>
              <p className="text-sm text-white">farmer rating</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="flex items-center"><Check className="w-4 h-4 text-[#E5A93C] mr-1" /><span className="text-sm">2-min booking</span></div>
            <div className="flex items-center"><Check className="w-4 h-4 text-[#E5A93C] mr-1" /><span className="text-sm">Insurance included</span></div>
            <div className="flex items-center"><Check className="w-4 h-4 text-[#E5A93C] mr-1" /><span className="text-sm">Free 48h cancellation</span></div>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-2xs p-4 sm:p-4 w-full max-w-sm flex flex-col">
          <h2 className="font-display text-xl font-extrabold text-gray-900 mb-4">Create your account</h2>
          {error && (
            <div className="mb-3 flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mb-3 flex items-start gap-2 p-3 rounded-xl bg-[#f0fdf4] border border-green-200 text-[#15803d] text-sm">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-2" style={{ colorScheme: 'light' }}>
            {/* Account type selector */}
            <div>
              <label className={labelClass}>Account type</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, role: 'USER' }))}
                  className={`relative flex items-center gap-2 p-2 rounded-md border text-left ${formData.role === 'USER' ? 'border-[#1B6A2E] bg-[#f0fdf4] ring-2 ring-[#1B6A2E]/15' : 'border-stone-200 bg-stone-50 hover:bg-stone-50'}`}
                >
                  {formData.role === 'USER' && <Check className="absolute top-1 right-1 w-4 h-4 text-[#1B6A2E]" />}
                  <User className={`w-4 h-4 ${formData.role === 'USER' ? 'text-[#1B6A2E]' : 'text-stone-400'}`} />
                  <div>
                    <p className={`text-sm font-medium ${formData.role === 'USER' ? 'text-[#1B6A2E]' : 'text-stone-800'}`}>Member</p>
                    <p className="text-[10px] text-stone-500">I want to rent</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, role: 'AGENCY' }))}
                  className={`flex items-center gap-2 p-2 rounded-md border text-left ${formData.role === 'AGENCY' ? 'border-[#1B6A2E] bg-[#f0fdf4] ring-2 ring-[#1B6A2E]/15' : 'border-stone-200 bg-stone-50 hover:bg-stone-50'}`}
                >
                  <Building2 className={`w-4 h-4 ${formData.role === 'AGENCY' ? 'text-[#1B6A2E]' : 'text-stone-400'}`} />
                  <div>
                    <p className={`text-sm font-medium ${formData.role === 'AGENCY' ? 'text-[#1B6A2E]' : 'text-stone-800'}`}>Agency</p>
                    <p className="text-[10px] text-stone-500">I list equipment</p>
                  </div>
                </button>
              </div>
            </div>

            {/* First / Last name – side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>First name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input id="firstName" name="firstName" type="text" required value={formData.firstName} onChange={handleChange} placeholder="John" className={inputClass} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Last name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input id="lastName" name="lastName" type="text" required value={formData.lastName} onChange={handleChange} placeholder="Doe" className={inputClass} />
                </div>
              </div>
            </div>

            {/* Username + Email – side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Username</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input id="username" name="username" type="text" required value={formData.username} onChange={handleChange} placeholder="john.doe" className={inputClass} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Email address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input id="email" name="email" type="email" required value={formData.email} onChange={handleChange} placeholder="john.doe@agriloc.com" className={inputClass} />
                </div>
              </div>
            </div>

            {/* Password + Confirm – side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input id="password" name="password" type={showPassword ? 'text' : 'password'} required value={formData.password} onChange={handleChange} placeholder="••••••••" className={inputClass} onFocus={() => setShowCriteria(true)} onBlur={() => setShowCriteria(false)} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <StrengthBar strength={strength} />
                {showCriteria && (
                  <p className="text-xs text-gray-600 mt-1">8 chars min · 1 uppercase · 1 number</p>
                )}
              </div>
              <div>
                <label className={labelClass}>Confirm password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input id="confirmPassword" name="confirmPassword" type={showConfirm ? 'text' : 'password'} required value={formData.confirmPassword} onChange={handleChange} placeholder="••••••••" className={inputClass} />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" aria-label={showConfirm ? 'Hide password' : 'Show password'}>
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Terms */}
            <div className="flex items-center text-xs mt-2">
              <input type="checkbox" id="terms" required className="form-checkbox h-3 w-3 text-[#1B6A2E] border-gray-300 rounded mr-1" />
              <label htmlFor="terms" className="text-gray-700">
                I accept the <a href="#" className="text-[#1B6A2E] hover:underline font-medium">Terms of Service</a> and <a href="#" className="text-[#1B6A2E] hover:underline font-medium">Privacy Policy</a>
              </label>
            </div>

            {/* Submit */}
            <button type="submit" disabled={loading || !formData.username || !formData.email || !formData.password || !formData.confirmPassword} className="w-full h-11 bg-[#1B6A2E] hover:bg-[#15572F] text-white font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-shadow">
              {loading && (
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /></svg>
              )}
              Create account
            </button>

            {/* Separator & Google */}
            <div className="flex items-center my-2">
              <hr className="flex-1 border-gray-300" />
              <span className="px-2 text-gray-500 text-sm">or</span>
              <hr className="flex-1 border-gray-300" />
            </div>
            <button type="button" className="w-full h-10 flex items-center justify-center gap-2 border border-[#1B6A2E] text-[#1B6A2E] rounded-xl hover:bg-[#EDF7F0] transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10v4h6.4c-.3 2-2 4-6.4 4-3.6 0-6.5-2.9-6.5-6.5S8.4 5 12 5c1.8 0 3 .7 3.7 1.3l2.5-2.5C17.4 2.6 15 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.5 0 9.8-4 9.8-9.8 0-.7-.1-1.3-.2-1.9H12z"/></svg>
              Continue with Google
            </button>
          </form>
          {/* Bottom link */}
          <p className="mt-3 text-center text-sm">
            Already have an account? <Link to="/login" className="text-[#1B6A2E] hover:underline font-medium">Sign in</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
