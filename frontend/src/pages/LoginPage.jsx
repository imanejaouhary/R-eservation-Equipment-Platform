import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Tractor, AlertCircle } from 'lucide-react';
import { loginUser } from '../services/user/api/userApi';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await loginUser({ email: email.trim(), password });
      login(data);
      navigate(data?.role === 'ADMIN' ? '/admin/users' : '/profile');
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.response?.status === 401
          ? 'Identifiants incorrects. Vérifiez votre email/nom d’utilisateur et mot de passe.'
          : 'Impossible de se connecter. Veuillez réessayer.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto">
        {/* AgriLoc Green Header Card */}
        <div className="agriloc-hero-bg rounded-t-2xl px-6 py-7 text-white shadow-sm">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wide uppercase mb-3">
            <Tractor className="w-3.5 h-3.5" />
            <span>AgriLoc • Espace Membre</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Bon retour sur AgriLoc</h1>
          <p className="text-sm text-green-100 mt-1">
            Connectez-vous pour gérer vos réservations et votre matériel agricole.
          </p>
        </div>

        {/* White Form Card */}
        <div className="bg-white rounded-b-2xl border border-t-0 border-stone-200/90 shadow-sm p-6 sm:p-8">
          {error && (
            <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Email ou nom d&apos;utilisateur
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jean.dupont@agriloc.fr"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-[#15803d] focus:ring-2 focus:ring-[#15803d]/15 transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-[#15803d] focus:ring-2 focus:ring-[#15803d]/15 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#15803d] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <span>{loading ? 'Connexion en cours...' : 'Se connecter'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-stone-100 text-center text-sm text-stone-600">
            Pas encore de compte ?{' '}
            <Link to="/register" className="font-semibold text-[#15803d] hover:text-[#166534] hover:underline">
              Créer un compte
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
