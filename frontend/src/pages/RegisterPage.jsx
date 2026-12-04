
import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Building2,
  Tractor,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Check,
  Circle,
  ShieldCheck,
} from 'lucide-react';
import { registerUser, resendVerification, verifyEmailCode } from '../api/userApi';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../utils/roleRoutes';
import AgencyRegistrationSteps from '../components/AgencyRegistrationSteps';

// Fine-grained components for performance
const StrengthBar = memo(({ strength }) => (
  <div className="mt-2 flex items-center gap-4">
    <div className="flex-1 flex gap-1 h-1 rounded overflow-hidden">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className={`flex-1 ${
            i <= strength
              ? i === 1
                ? 'bg-red-500'
                : i === 2
                  ? 'bg-orange-500'
                  : i === 3
                    ? 'bg-yellow-500'
                    : 'bg-green-500'
              : 'bg-gray-300'
          }`}
        />
      ))}
    </div>
    <span className="text-xs font-medium text-gray-800">
      {['Weak', 'Fair', 'Good', 'Strong'][strength - 1] || 'Weak'}
    </span>
  </div>
));

const INITIAL_AGENCY_DATA = {
  companyName: '',
  businessSector: '',
  foundedYear: '',
  description: '',
  logoUrl: '',
  businessEmail: '',
  businessPhone: '',
  address: '',
  city: '',
  region: '',
  website: '',
  ice: '',
  taxId: '',
  tradeRegister: '',
  documents: [],
};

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
  const [agencyData, setAgencyData] = useState(INITIAL_AGENCY_DATA);
  const [agencyStep, setAgencyStep] = useState(1);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showCriteria, setShowCriteria] = useState(false);
  const [step, setStep] = useState('form');
  const [emailSent, setEmailSent] = useState('');
  const [registeredRole, setRegisteredRole] = useState('USER');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState('');

  const { currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  // ---- password strength ----
  const passwordStrength = useCallback((pwd) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  }, []);

  const [strength, setStrength] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setStrength(passwordStrength(formData.password)), 150);
    return () => clearTimeout(t);
  }, [formData.password, passwordStrength]);

  const validateAgencyStep = useCallback(
    (stepNum) => {
      if (stepNum === 1) {
        if (!agencyData.companyName.trim()) {
          return 'Company / Agency name is required.';
        }
        if (!agencyData.businessSector.trim()) {
          return 'Business sector is required.';
        }
        if (agencyData.foundedYear.trim()) {
          const yr = Number(agencyData.foundedYear.trim());
          const maxYear = new Date().getFullYear();
          if (!Number.isInteger(yr) || yr < 1900 || yr > maxYear) {
            return `Year of establishment must be between 1900 and ${maxYear}.`;
          }
        }
      }

      if (stepNum === 2) {
        if (
          agencyData.businessEmail.trim() &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(agencyData.businessEmail.trim())
        ) {
          return 'Please enter a valid professional email address.';
        }
      }

      return '';
    },
    [agencyData]
  );

  const handleNextAgencyStep = useCallback(() => {
    const validationMsg = validateAgencyStep(agencyStep);
    if (validationMsg) {
      setError(validationMsg);
      return;
    }
    setError('');
    setAgencyStep((s) => Math.min(4, s + 1));
  }, [agencyStep, validateAgencyStep]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setError('');
      setSuccess('');

      if (formData.role === 'AGENCY') {
        const step1Err = validateAgencyStep(1);
        if (step1Err) {
          setAgencyStep(1);
          setError(step1Err);
          return;
        }

        const step2Err = validateAgencyStep(2);
        if (step2Err) {
          setAgencyStep(2);
          setError(step2Err);
          return;
        }
      }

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
        const agencyPayload =
          formData.role === 'AGENCY'
            ? {
                companyName: agencyData.companyName.trim(),
                businessSector: agencyData.businessSector.trim(),
                foundedYear: agencyData.foundedYear.trim()
                  ? Number(agencyData.foundedYear.trim())
                  : null,
                description: agencyData.description.trim() || null,
                logoUrl: agencyData.logoUrl.trim() || null,
                businessEmail: agencyData.businessEmail.trim() || null,
                businessPhone: agencyData.businessPhone.trim() || null,
                address: agencyData.address.trim() || null,
                city: agencyData.city.trim() || null,
                region: agencyData.region.trim() || null,
                website: agencyData.website.trim() || null,
                ice: agencyData.ice.trim() || null,
                taxId: agencyData.taxId.trim() || null,
                tradeRegister: agencyData.tradeRegister.trim() || null,
                documents: agencyData.documents,
              }
            : undefined;

        await registerUser({
          username: formData.username.trim(),
          email: formData.email.trim(),
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          password: formData.password,
          role: formData.role,
          agencyProfile: agencyPayload,
        });

        setEmailSent(formData.email.trim());
        setRegisteredRole(formData.role);
        setStep('emailSent');
        setResendMessage('');
        setResendError('');
        toast.success(`Verification code sent to ${formData.email.trim()}!`);
      } catch (err) {
        const msg =
          err.response?.data?.message ||
          'Registration failed. Please check that the username and email are available.';
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [formData, agencyData, validateAgencyStep]
  );

  const handleResendVerification = useCallback(async () => {
    if (!emailSent) return;

    setResendLoading(true);
    setResendMessage('');
    setResendError('');

    try {
      const res = await resendVerification(emailSent);
      const msg = res?.data?.message || 'Verification code resent successfully.';
      setResendMessage(msg);
      toast.success(msg);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to resend verification code.';
      setResendError(msg);
      toast.error(msg);
    } finally {
      setResendLoading(false);
    }
  }, [emailSent]);

  const handleVerifyCode = useCallback(
    async (e) => {
      e.preventDefault();
      if (!emailSent || otpCode.trim().length < 6) {
        setResendError('Please enter the 6-digit verification code sent to your email.');
        return;
      }
      setVerifyLoading(true);
      setResendError('');
      setResendMessage('');
      try {
        const res = await verifyEmailCode({ email: emailSent, code: otpCode.trim() });
        const msg = res?.data?.message || 'Email verified successfully! Redirecting to login...';
        setVerifySuccess(msg);
        toast.success(msg);
        setTimeout(() => navigate('/login'), 1500);
      } catch (err) {
        const msg = err?.response?.data?.message || 'Invalid or expired verification code.';
        setResendError(msg);
        toast.error(msg);
      } finally {
        setVerifyLoading(false);
      }
    },
    [emailSent, otpCode, navigate]
  );

  const inputClass =
    'w-full h-10 pl-10 pr-2 rounded-md border border-gray-300 bg-white text-gray-900 caret-[#1F6B3A] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 transition-all';
  const labelClass = 'text-gray-800 text-xs font-medium mb-1';

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathForRole(currentUser.role)} replace />;
  }

  const isAgency = formData.role === 'AGENCY';

  return (
    <div className="min-h-[100dvh] bg-[#F7F5EF] flex flex-col" style={{ minHeight: '100dvh' }}>
      {/* Header */}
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
        <Link to="/login" className="text-[#1B6A2E] hover:underline font-medium">
          Sign in
        </Link>
      </header>

      {/* Main area */}
      <section
        className={`flex-1 flex flex-col lg:flex-row items-stretch mx-auto my-4 p-4 lg:p-6 bg-[#1B6A2E] rounded-2xl text-white w-full ${
          isAgency ? 'max-w-6xl' : 'max-w-5xl'
        }`}
      >
        {/* Hero */}
        <div className="flex-1 flex flex-col justify-center p-4 lg:p-6">
          <div
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#E5A93C] text-gray-900 text-xs font-semibold tracking-wide uppercase mb-2"
            style={{ width: 'fit-content' }}
          >
            {isAgency ? 'AGENCY ONBOARDING' : 'SIGN UP'}
          </div>

          <h1 className="text-3xl font-display font-bold mb-2">
            {isAgency ? 'Register your agricultural agency' : 'Join the AgriLoc platform'}
          </h1>

          <p className="text-lg opacity-90 mb-4">
            {isAgency
              ? 'Create your enterprise profile, list your fleet, and manage farmer bookings professionally.'
              : 'Rent agricultural equipment from neighbors and trusted partners.'}
          </p>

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
            <div className="flex items-center">
              <Check className="w-4 h-4 text-[#E5A93C] mr-1" />
              <span className="text-sm">2-min booking</span>
            </div>
            <div className="flex items-center">
              <Check className="w-4 h-4 text-[#E5A93C] mr-1" />
              <span className="text-sm">Insurance included</span>
            </div>
            <div className="flex items-center">
              <Check className="w-4 h-4 text-[#E5A93C] mr-1" />
              <span className="text-sm">Free 48h cancellation</span>
            </div>
          </div>
        </div>

        {/* Form Card */}
        <div
          className={`bg-white rounded-2xl shadow-2xs p-4 sm:p-5 w-full flex flex-col transition-all ${
            isAgency && step === 'form' ? 'lg:max-w-xl' : 'max-w-sm'
          }`}
        >
          {step === 'emailSent' ? (
            <div className="py-4 px-2 text-center text-gray-900 flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-[#EDF7F0] text-[#1B6A2E] flex items-center justify-center mb-4">
                <Mail className="w-6 h-6" />
              </div>

              <h2 className="font-display text-xl font-extrabold text-gray-900 mb-2">
                Verify your email
              </h2>

              <p className="text-sm text-gray-600 mb-4">
                We sent a 6-digit verification code to <strong className="text-gray-900">{emailSent}</strong>.
                Enter the code below to activate your account.
              </p>

              {registeredRole === 'AGENCY' && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-left">
                  Your agency enterprise profile has been saved with status{' '}
                  <strong>Pending verification</strong>. Email verification activates your login,
                  while professional verification is reviewed separately by an administrator.
                </p>
              )}

              {verifySuccess && (
                <div className="w-full mb-3 flex items-start gap-2 p-3 rounded-xl bg-[#f0fdf4] border border-green-200 text-[#15803d] text-xs text-left">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{verifySuccess}</span>
                </div>
              )}

              {resendMessage && (
                <div className="w-full mb-3 flex items-start gap-2 p-3 rounded-xl bg-[#f0fdf4] border border-green-200 text-[#15803d] text-xs text-left">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{resendMessage}</span>
                </div>
              )}

              {resendError && (
                <div className="w-full mb-3 flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs text-left">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{resendError}</span>
                </div>
              )}

              <form onSubmit={handleVerifyCode} className="w-full space-y-3 mb-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full h-12 rounded-xl border border-gray-300 bg-white text-gray-900 text-center font-mono text-2xl font-bold tracking-[0.4em] focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/20"
                />
                <button
                  type="submit"
                  disabled={verifyLoading || otpCode.length < 6 || !!verifySuccess}
                  className="w-full h-11 bg-[#1B6A2E] hover:bg-[#15572F] text-white font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-shadow cursor-pointer"
                >
                  {verifyLoading ? 'Verifying...' : 'Verify & Activate Account'}
                </button>
              </form>

              <button
                type="button"
                disabled={resendLoading}
                onClick={handleResendVerification}
                className="w-full h-10 border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {resendLoading ? 'Sending...' : 'Resend verification code'}
              </button>

              <Link to="/login" className="mt-4 text-sm text-[#1B6A2E] hover:underline font-medium">
                Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <h2 className="font-display text-xl font-extrabold text-gray-900 mb-4">
                {isAgency ? 'Create your agency account' : 'Create your account'}
              </h2>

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

              <form onSubmit={handleSubmit} className="space-y-3" style={{ colorScheme: 'light' }}>
                {/* Account type selector */}
                <div>
                  <label className={labelClass}>Account type</label>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setFormData((prev) => ({ ...prev, role: 'USER' }));
                      }}
                      className={`relative flex items-center gap-2 p-2 rounded-md border text-left cursor-pointer ${
                        formData.role === 'USER'
                          ? 'border-[#1B6A2E] bg-[#f0fdf4] ring-2 ring-[#1B6A2E]/15'
                          : 'border-stone-200 bg-stone-50 hover:bg-stone-100/70'
                      }`}
                    >
                      {formData.role === 'USER' && (
                        <Check className="absolute top-1 right-1 w-4 h-4 text-[#1B6A2E]" />
                      )}
                      <User
                        className={`w-4 h-4 ${
                          formData.role === 'USER' ? 'text-[#1B6A2E]' : 'text-stone-400'
                        }`}
                      />
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            formData.role === 'USER' ? 'text-[#1B6A2E]' : 'text-stone-800'
                          }`}
                        >
                          Member
                        </p>
                        <p className="text-[10px] text-stone-500">I want to rent</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setFormData((prev) => ({ ...prev, role: 'AGENCY' }));
                      }}
                      className={`relative flex items-center gap-2 p-2 rounded-md border text-left cursor-pointer ${
                        formData.role === 'AGENCY'
                          ? 'border-[#1B6A2E] bg-[#f0fdf4] ring-2 ring-[#1B6A2E]/15'
                          : 'border-stone-200 bg-stone-50 hover:bg-stone-100/70'
                      }`}
                    >
                      {formData.role === 'AGENCY' && (
                        <Check className="absolute top-1 right-1 w-4 h-4 text-[#1B6A2E]" />
                      )}
                      <Building2
                        className={`w-4 h-4 ${
                          formData.role === 'AGENCY' ? 'text-[#1B6A2E]' : 'text-stone-400'
                        }`}
                      />
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            formData.role === 'AGENCY' ? 'text-[#1B6A2E]' : 'text-stone-800'
                          }`}
                        >
                          Agency
                        </p>
                        <p className="text-[10px] text-stone-500">I list equipment</p>
                      </div>
                    </button>
                  </div>
                </div>

                {isAgency ? (
                  <AgencyRegistrationSteps
                    agencyStep={agencyStep}
                    setAgencyStep={setAgencyStep}
                    agencyData={agencyData}
                    setAgencyData={setAgencyData}
                    formData={formData}
                    onFormChange={handleChange}
                    termsAccepted={termsAccepted}
                    setTermsAccepted={setTermsAccepted}
                    showPassword={showPassword}
                    setShowPassword={setShowPassword}
                    showConfirm={showConfirm}
                    setShowConfirm={setShowConfirm}
                    showCriteria={showCriteria}
                    setShowCriteria={setShowCriteria}
                    strength={strength}
                    StrengthBar={StrengthBar}
                    loading={loading}
                    onNextStep={handleNextAgencyStep}
                    onClearError={() => setError('')}
                    onError={(msg) => setError(msg)}
                  />
                ) : (
                  <>
                    {/* First / Last name */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>First name</label>
                        <div className="relative">
                          <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="firstName"
                            name="firstName"
                            type="text"
                            required
                            value={formData.firstName}
                            onChange={handleChange}
                            placeholder="John"
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Last name</label>
                        <div className="relative">
                          <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="lastName"
                            name="lastName"
                            type="text"
                            required
                            value={formData.lastName}
                            onChange={handleChange}
                            placeholder="Doe"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Username + Email */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>Username</label>
                        <div className="relative">
                          <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="username"
                            name="username"
                            type="text"
                            required
                            value={formData.username}
                            onChange={handleChange}
                            placeholder="john.doe"
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Email address</label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="john.doe@agriloc.com"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Password + Confirm */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>Password</label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="••••••••"
                            className={inputClass}
                            onFocus={() => setShowCriteria(true)}
                            onBlur={() => setShowCriteria(false)}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>

                        <StrengthBar strength={strength} />

                        {showCriteria && (
                          <p className="text-xs text-gray-600 mt-1">
                            8 chars min · 1 uppercase · 1 number
                          </p>
                        )}
                      </div>

                      <div>
                        <label className={labelClass}>Confirm password</label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="confirmPassword"
                            name="confirmPassword"
                            type={showConfirm ? 'text' : 'password'}
                            required
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            placeholder="••••••••"
                            className={inputClass}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirm(!showConfirm)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            aria-label={showConfirm ? 'Hide password' : 'Show password'}
                          >
                            {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Terms */}
                    <div className="flex items-center text-xs mt-2">
                      <input
                        type="checkbox"
                        id="terms"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        required
                        className="form-checkbox h-3 w-3 text-[#1B6A2E] border-gray-300 rounded mr-1"
                      />
                      <label htmlFor="terms" className="text-gray-700">
                        I accept the{' '}
                        <a href="#" className="text-[#1B6A2E] hover:underline font-medium">
                          Terms of Service
                        </a>{' '}
                        and{' '}
                        <a href="#" className="text-[#1B6A2E] hover:underline font-medium">
                          Privacy Policy
                        </a>
                      </label>
                    </div>

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={
                        loading ||
                        !formData.username ||
                        !formData.email ||
                        !formData.password ||
                        !formData.confirmPassword
                      }
                      className="w-full h-11 bg-[#1B6A2E] hover:bg-[#15572F] text-white font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-shadow"
                    >
                      {loading && (
                        <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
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
                      Create account
                    </button>

                    {/* Separator & Google */}
                    <div className="flex items-center my-2">
                      <hr className="flex-1 border-gray-300" />
                      <span className="px-2 text-gray-500 text-sm">or</span>
                      <hr className="flex-1 border-gray-300" />
                    </div>

                    <button
                      type="button"
                      className="w-full h-10 flex items-center justify-center gap-2 border border-[#1B6A2E] text-[#1B6A2E] rounded-xl hover:bg-[#EDF7F0] transition-colors"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path
                          fill="#EA4335"
                          d="M12 10v4h6.4c-.3 2-2 4-6.4 4-3.6 0-6.5-2.9-6.5-6.5S8.4 5 12 5c1.8 0 3 .7 3.7 1.3l2.5-2.5C17.4 2.6 15 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.5 0 9.8-4 9.8-9.8 0-.7-.1-1.3-.2-1.9H12z"
                        />
                      </svg>
                      Continue with Google
                    </button>
                  </>
                )}
              </form>

              {/* Bottom link */}
              <p className="mt-3 text-center text-sm text-gray-700">
                Already have an account?{' '}
                <Link to="/login" className="text-[#1B6A2E] hover:underline font-medium">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
