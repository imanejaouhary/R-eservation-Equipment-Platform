import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound, AlertCircle, Eye, EyeOff, ArrowRight, Lock } from 'lucide-react';
import { verifyAdminAccessCode } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes';

export const ADMIN_GATE_STORAGE_KEY = 'agriloc_admin_gate';

export default function AdminAccessPage() {
  const [accessCode, setAccessCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const { currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const currentRole = isAuthenticated ? normalizeRole(currentUser?.role) : null;

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  if (isAuthenticated && currentRole === 'ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const formatCooldown = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    if (mins > 0) {
      return `${mins} min ${String(secs).padStart(2, '0')} s`;
    }
    return `${secs} s`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cooldownSeconds > 0 || loading) return;

    const trimmed = accessCode.trim();
    if (!trimmed) {
      setError("Veuillez saisir le code secret d'accès administrateur.");
      return;
    }

    setError('');
    setLoading(true);
    try {
      const response = await verifyAdminAccessCode(trimmed);
      const data = response?.data ?? response;

      if (!data?.valid || !data?.adminGateToken) {
        setError("Réponse de validation invalide.");
        return;
      }

      const ttlMs = (Number(data.expiresInSeconds) || 600) * 1000;
      sessionStorage.setItem(
        ADMIN_GATE_STORAGE_KEY,
        JSON.stringify({
          token: data.adminGateToken,
          expiresAt: Date.now() + ttlMs,
        })
      );

      setAccessCode('');
      navigate('/admin/login', { replace: true });
    } catch (err) {
      setAccessCode('');
      sessionStorage.removeItem(ADMIN_GATE_STORAGE_KEY);
      if (err.response) {
        const status = err.response.status;
        const backendMsg = err.response.data?.message;
        const retryAfter = Number(
          err.response.data?.retryAfterSeconds || err.response.headers?.['retry-after'] || 0
        );
        if (status === 429) {
          setCooldownSeconds(retryAfter > 0 ? retryAfter : 60);
          setError(
            backendMsg ||
              'Trop de tentatives échouées. Veuillez patienter avant de réessayer.'
          );
        } else {
          setError(
            backendMsg || "Code d'accès administrateur incorrect. Accès refusé."
          );
        }
      } else {
        setError('Impossible de joindre le serveur de vérification.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex flex-col px-4 sm:px-6 lg:px-8">
      <header className="w-full max-w-7xl mx-auto flex justify-between items-center py-4">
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

        {isAuthenticated ? (
          <Link
            to={getDashboardPathForRole(currentRole)}
            className="text-sm font-semibold text-[#1B6A2E] hover:underline"
          >
            Retour à mon espace
          </Link>
        ) : (
          <Link to="/login" className="text-sm font-semibold text-[#1B6A2E] hover:underline">
            Connexion utilisateur
          </Link>
        )}
      </header>

      <main className="flex-1 flex items-center justify-center w-full py-8">
        <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200/90 shadow-md overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-[#1B6A2E] via-[#24823A] to-[#1B6A2E]" />
          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-12 h-12 rounded-xl bg-[#EDF7F0] border border-[#1B6A2E]/15 text-[#1B6A2E] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#1B6A2E]">
                  Zone sécurisée
                </span>
                <h1 className="font-display text-2xl font-extrabold text-gray-900">
                  Accès Administrateur
                </h1>
              </div>
            </div>

        <p className="text-sm text-gray-600 mb-5">
          Saisissez le code secret d&apos;accès administrateur pour accéder à la page de connexion réservée aux administrateurs AgriLoc.
        </p>

        {isAuthenticated && currentRole !== 'ADMIN' && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
            <Lock className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">
                Session active détectée ({currentRole === 'AGENCY' ? 'Agence' : 'Membre'})
              </p>
              <p className="mt-0.5">
                L&apos;espace administrateur est strictement réservé aux comptes possédant le rôle ADMIN.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm space-y-1">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            {cooldownSeconds > 0 && (
              <p className="pl-6 text-xs font-semibold text-red-800">
                Nouvelle tentative possible dans {formatCooldown(cooldownSeconds)}.
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4" style={{ colorScheme: 'light' }}>
          <div>
            <label htmlFor="admin-access-code" className="block text-gray-700 text-xs font-semibold mb-1.5">
              Code secret administrateur
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-access-code"
                type={showCode ? 'text' : 'password'}
                autoComplete="off"
                required
                disabled={cooldownSeconds > 0 || loading}
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-12 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 caret-[#1F6B3A] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 disabled:bg-gray-100 disabled:cursor-not-allowed transition-all"
              />
              <button
                type="button"
                onClick={() => setShowCode(!showCode)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label={showCode ? 'Masquer le code' : 'Afficher le code'}
              >
                {showCode ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || cooldownSeconds > 0}
            className="w-full bg-[#1B6A2E] hover:bg-[#15572F] text-white font-semibold py-2.5 rounded-xl disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? 'Vérification en cours...' : 'Vérifier le code'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
          </div>
        </div>
      </main>
    </div>
  );
}
