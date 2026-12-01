import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, AlertCircle, Eye, EyeOff, Tractor, CheckCircle2 } from 'lucide-react';
import { adminLogin } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { normalizeRole } from '../utils/roleRoutes';
import { ADMIN_GATE_STORAGE_KEY } from './AdminAccessPage';

function readValidAdminGate() {
  try {
    const raw = sessionStorage.getItem(ADMIN_GATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token || !parsed?.expiresAt || Date.now() >= Number(parsed.expiresAt)) {
      sessionStorage.removeItem(ADMIN_GATE_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(ADMIN_GATE_STORAGE_KEY);
    return null;
  }
}

export default function AdminLoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [gateInvalidated, setGateInvalidated] = useState(false);

  const { currentUser, isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIdentifier('');
    setPassword('');
    setShowPassword(false);
  }, [location.key]);

  if (isAuthenticated && normalizeRole(currentUser?.role) === 'ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const gate = readValidAdminGate();
  if (!gate || gateInvalidated) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const activeGate = readValidAdminGate();
    if (!activeGate) {
      setGateInvalidated(true);
      setLoading(false);
      return;
    }

    try {
      const response = await adminLogin({
        username: identifier.trim(),
        password,
        adminGateToken: activeGate.token,
      });
      const data = response?.data ?? response;
      const user = data?.user;
      const role = normalizeRole(user?.role);

      if (!data?.token || !user || role !== 'ADMIN' || user.emailVerified !== true) {
        setError('Accès refusé : privilèges administrateur requis.');
        return;
      }

      sessionStorage.removeItem(ADMIN_GATE_STORAGE_KEY);
      login(data);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      if (err.response) {
        const status = err.response.status;
        const backendMsg = err.response.data?.message || '';
        if (
          status === 403 &&
          (backendMsg.toLowerCase().includes('code secret') ||
            backendMsg.toLowerCase().includes('expirée'))
        ) {
          sessionStorage.removeItem(ADMIN_GATE_STORAGE_KEY);
          setGateInvalidated(true);
          return;
        }
        setError(
          backendMsg ||
            (status === 401
              ? 'Identifiant ou mot de passe administrateur incorrect.'
              : 'Connexion administrateur refusée.')
        );
      } else {
        setError('Impossible de joindre le serveur.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetGate = () => {
    sessionStorage.removeItem(ADMIN_GATE_STORAGE_KEY);
    navigate('/admin', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-8">
      <header className="w-full max-w-5xl flex justify-between items-center py-4 mb-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-[#1B6A2E] rounded-xl flex items-center justify-center">
            <Tractor className="w-5 h-5 text-white" />
          </div>
          <span className="font-display text-[#1B6A2E] font-extrabold text-lg">AgriLoc</span>
        </Link>
        <button
          type="button"
          onClick={handleResetGate}
          className="text-sm font-semibold text-[#1B6A2E] hover:underline cursor-pointer"
        >
          Saisir un autre code d&apos;accès
        </button>
      </header>

      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200/90 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-[#1B6A2E] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#1B6A2E]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Code secret vérifié
            </span>
            <h1 className="font-display text-2xl font-extrabold text-gray-900">
              Connexion Administrateur
            </h1>
          </div>
        </div>

        <p className="text-sm text-gray-600 mb-5">
          Connectez-vous avec un compte disposant du rôle <strong className="text-gray-900">ADMIN</strong>. Les comptes membres et agences sont automatiquement bloqués.
        </p>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4" style={{ colorScheme: 'light' }}>
          <div>
            <label htmlFor="admin-username" className="block text-gray-700 text-xs font-semibold mb-1.5">
              Email ou identifiant administrateur
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-username"
                type="text"
                autoComplete="off"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@agriloc.fr"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 caret-[#1F6B3A] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 transition-all"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-gray-700 text-xs font-semibold mb-1.5">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-12 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 caret-[#1F6B3A] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1B6A2E] hover:bg-[#15572F] text-white font-semibold py-2.5 rounded-xl disabled:opacity-60 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? 'Authentification...' : 'Accéder à l’espace Admin'}
          </button>
        </form>
      </div>
    </div>
  );
}
