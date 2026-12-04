import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Building2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Check,
  Circle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { registerUser, resendVerification, verifyEmailCode } from '../api/userApi';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../utils/roleRoutes';
import AgencyRegistrationSteps from '../components/AgencyRegistrationSteps';
import AuthShell from '../components/AuthShell';

const StrengthBar = memo(({ strength }) => (
  <div className="flex items-center gap-3">
    <div className="flex-1 flex gap-1.5 h-1.5 rounded overflow-hidden">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className={`flex-1 rounded-full transition-colors ${
            i <= strength
              ? i === 1
                ? 'bg-red-500'
                : i === 2
                  ? 'bg-orange-500'
                  : i === 3
                    ? 'bg-amber-400'
                    : 'bg-[#1B6B3A]'
              : 'bg-gray-200 dark:bg-white/10'
          }`}
        />
      ))}
    </div>
    <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">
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
    (stepNumber) => {
      if (stepNumber === 1) {
        if (!agencyData.companyName.trim()) return 'Company name is required.';
        if (!agencyData.businessSector.trim()) return 'Business sector is required.';
      }
      if (stepNumber === 2) {
        if (!agencyData.businessEmail.trim()) return 'Business email is required.';
        if (!agencyData.businessPhone.trim()) return 'Business phone is required.';
        if (!agencyData.address.trim()) return 'Business address is required.';
        if (!agencyData.city.trim()) return 'City is required.';
        if (!agencyData.region.trim()) return 'Region is required.';
      }
      return '';
    },
    [agencyData]
  );

  const handleNextAgencyStep = useCallback(() => {
    const validationError = validateAgencyStep(agencyStep);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    setAgencyStep((prev) => Math.min(prev + 1, 4));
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

  const criteriaList = useMemo(
    () => [
      { label: '8+ characters', valid: formData.password.length >= 8 },
      { label: '1 uppercase', valid: /[A-Z]/.test(formData.password) },
      { label: '1 number', valid: /\d/.test(formData.password) },
      { label: '1 symbol', valid: /[^A-Za-z0-9]/.test(formData.password) },
    ],
    [formData.password]
  );

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathForRole(currentUser.role)} replace />;
  }

  const isAgency = formData.role === 'AGENCY';

  const inputClass =
    'w-full h-10 pl-9 pr-3 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-sm text-gray-900 dark:text-white placeholder:text-gray-400 shadow-2xs focus:outline-none focus:border-[#1B6B3A] focus:ring-4 focus:ring-[#1B6B3A]/10 transition-all';
  const labelClass = 'block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1';

  return (
    <AuthShell
      headline={
        isAgency
          ? 'Turn idle machinery into steady farm revenue.'
          : 'Get the right equipment in your field, on schedule.'
      }
      quote={
        isAgency
          ? '“Listing our 6 tractors and combine on AgriLoc filled every quiet week between harvests. Payments arrive like clockwork.”'
          : '“No more calling ten neighbors during peak harvest. I check live availability, book with insurance, and get back to work.”'
      }
      author={isAgency ? 'SARL Beauce Agri' : 'Lucie Bernard'}
      authorRole={isAgency ? 'Verified Fleet Partner · Bonneval' : 'Organic Grower · Mainvilliers'}
      topRightText="Already have an account?"
      topRightLink="/login"
      topRightLabel="Sign in"
      wide={isAgency && step === 'form'}
    >
      {step === 'emailSent' ? (
        <div className="py-4 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-[#EDF7F0] dark:bg-emerald-950/50 text-[#1B6B3A] dark:text-emerald-400 flex items-center justify-center mb-4">
            <Mail className="w-6 h-6" />
          </div>

          <h2 className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mb-2">
            Check your inbox
          </h2>

          <p className="text-[13px] text-gray-500 dark:text-gray-400 mb-5 max-w-sm">
            We sent a 6-digit verification code to{' '}
            <strong className="text-gray-900 dark:text-white">{emailSent}</strong>. Enter it below
            to activate your account.
          </p>

          {registeredRole === 'AGENCY' && (
            <div className="w-full text-xs text-amber-800 dark:text-amber-200 bg-[#FDF8EC] dark:bg-amber-950/30 border border-[#F3E3BD] dark:border-amber-800/40 rounded-xl p-3.5 mb-4 text-left">
              Your agency profile is saved as <strong>Pending verification</strong>. Email
              verification activates your login while an administrator reviews your business details.
            </div>
          )}

          {verifySuccess && (
            <div className="w-full mb-3 flex items-start gap-2 p-3 rounded-xl bg-[#EDF7F0] border border-emerald-200 text-[#1B6B3A] text-xs text-left font-medium">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{verifySuccess}</span>
            </div>
          )}

          {resendMessage && (
            <div className="w-full mb-3 flex items-start gap-2 p-3 rounded-xl bg-[#EDF7F0] border border-emerald-200 text-[#1B6B3A] text-xs text-left font-medium">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{resendMessage}</span>
            </div>
          )}

          {resendError && (
            <div className="w-full mb-3 flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs text-left">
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
              className="w-full h-13 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50/70 dark:bg-white/[0.04] text-gray-900 dark:text-white text-center font-mono text-2xl font-bold tracking-[0.45em] focus:outline-none focus:border-[#1B6B3A] focus:ring-4 focus:ring-[#1B6B3A]/15"
            />
            <button
              type="submit"
              disabled={verifyLoading || otpCode.length < 6 || !!verifySuccess}
              className="w-full h-11 bg-[#1B6B3A] hover:bg-[#15572F] text-white text-sm font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {verifyLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  Verify &amp; Activate Account
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            disabled={resendLoading}
            onClick={handleResendVerification}
            className="w-full h-10 border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300 text-xs font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {resendLoading ? 'Sending...' : 'Resend verification code'}
          </button>

          <Link to="/login" className="mt-5 text-xs text-[#1B6B3A] dark:text-emerald-400 hover:underline font-semibold">
            ← Back to sign in
          </Link>
        </div>
      ) : (
        <div>
          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-[28px] font-extrabold text-gray-900 dark:text-white tracking-tight">
              {isAgency ? 'Partner Agency Setup' : 'Create your account'}
            </h2>
            <p className="text-[13px] text-gray-500 dark:text-gray-400 mt-1">
              Get started in less than 2 minutes.
            </p>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200/80 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 flex items-start gap-2 p-3.5 rounded-xl bg-[#EDF7F0] border border-emerald-200 text-[#1B6B3A] text-xs">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Linear/Stripe-style Segmented Control */}
            <div className="p-1 bg-gray-100 dark:bg-white/[0.05] rounded-xl grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setFormData((prev) => ({ ...prev, role: 'USER' }));
                }}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  formData.role === 'USER'
                    ? 'bg-white dark:bg-[#15221B] text-gray-900 dark:text-white shadow-xs'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                <User size={14} className={formData.role === 'USER' ? 'text-[#1B6B3A] dark:text-emerald-400' : ''} />
                Farmer (Rent)
              </button>

              <button
                type="button"
                onClick={() => {
                  setError('');
                  setFormData((prev) => ({ ...prev, role: 'AGENCY' }));
                }}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  formData.role === 'AGENCY'
                    ? 'bg-white dark:bg-[#15221B] text-gray-900 dark:text-white shadow-xs'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                <Building2 size={14} className={formData.role === 'AGENCY' ? 'text-[#1B6B3A] dark:text-emerald-400' : ''} />
                Agency (List fleet)
              </button>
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>First name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                      <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Username</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="john@agriloc.com"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        onFocus={() => setShowCriteria(true)}
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Confirm password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                        aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      >
                        {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                </div>

                {showCriteria && formData.password && (
                  <div className="bg-gray-50 dark:bg-white/[0.03] rounded-xl p-3 border border-gray-200/80 dark:border-white/10 space-y-2">
                    <StrengthBar strength={strength} />
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                      {criteriaList.map((c) => (
                        <div key={c.label} className="flex items-center gap-1 text-[11px]">
                          {c.valid ? (
                            <Check className="w-3 h-3 text-[#1B6B3A] dark:text-emerald-400 shrink-0" />
                          ) : (
                            <Circle className="w-3 h-3 text-gray-300 dark:text-gray-600 shrink-0" />
                          )}
                          <span className={c.valid ? 'text-[#1B6B3A] dark:text-emerald-400 font-medium' : 'text-gray-500'}>
                            {c.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    id="terms"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    required
                    className="h-3.5 w-3.5 accent-[#1B6B3A] border-gray-300 rounded"
                  />
                  <span>
                    I agree to the{' '}
                    <a href="#" className="text-gray-900 dark:text-white hover:underline font-medium">
                      Terms
                    </a>{' '}
                    and{' '}
                    <a href="#" className="text-gray-900 dark:text-white hover:underline font-medium">
                      Privacy Policy
                    </a>
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={
                    loading ||
                    !formData.username ||
                    !formData.email ||
                    !formData.password ||
                    !formData.confirmPassword
                  }
                  className="w-full h-11 bg-[#1B6B3A] hover:bg-[#15572F] active:scale-[0.99] text-white text-sm font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create account
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </>
            )}
          </form>

          <p className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="text-[#1B6B3A] dark:text-emerald-400 font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}
