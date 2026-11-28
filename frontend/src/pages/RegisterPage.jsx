import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, UserPlus, Tractor, AlertCircle, CheckCircle2, Building2 } from 'lucide-react';
import { registerUser } from '../services/user/userApi';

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
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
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
      setSuccess('Compte créé avec succès ! Redirection vers la connexion...');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Erreur lors de l’inscription. Vérifiez que le nom d’utilisateur et l’email sont disponibles.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-[#15803d] focus:ring-2 focus:ring-[#15803d]/15 transition-all';

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg w-full mx-auto">
        {/* AgriLoc Green Header Card */}
        <div className="agriloc-hero-bg rounded-t-2xl px-6 py-7 text-white shadow-sm">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wide uppercase mb-3">
            <Tractor className="w-3.5 h-3.5" />
            <span>AgriLoc • Nouveau Compte</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Rejoignez la plateforme AgriLoc</h1>
          <p className="text-sm text-green-100 mt-1">
            Créez votre compte pour réserver des tracteurs, moissonneuses et équipements près de chez vous.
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

          {success && (
            <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#f0fdf4] border border-green-200 text-[#15803d] text-sm">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Account Type Selector: USER vs AGENCY */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-2">
                Type de compte
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, role: 'USER' }))}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    formData.role === 'USER'
                      ? 'border-[#15803d] bg-[#f0fdf4] ring-2 ring-[#15803d]/15'
                      : 'border-stone-200 bg-stone-50/50 hover:bg-stone-50'
                  }`}
                >
                  <User
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      formData.role === 'USER' ? 'text-[#15803d]' : 'text-stone-400'
                    }`}
                  />
                  <div>
                    <p className={`text-sm font-bold ${formData.role === 'USER' ? 'text-[#15803d]' : 'text-stone-800'}`}>
                      Membre
                    </p>
                    <p className="text-[11px] text-stone-500">Je veux louer du matériel</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, role: 'AGENCY' }))}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    formData.role === 'AGENCY'
                      ? 'border-[#15803d] bg-[#f0fdf4] ring-2 ring-[#15803d]/15'
                      : 'border-stone-200 bg-stone-50/50 hover:bg-stone-50'
                  }`}
                >
                  <Building2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      formData.role === 'AGENCY' ? 'text-[#15803d]' : 'text-stone-400'
                    }`}
                  />
                  <div>
                    <p className={`text-sm font-bold ${formData.role === 'AGENCY' ? 'text-[#15803d]' : 'text-stone-800'}`}>
                      Agence
                    </p>
                    <p className="text-[11px] text-stone-500">Je propose mes articles</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Prénom
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="Pierre"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="lastName" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Nom
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="Martin"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="username" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Nom d&apos;utilisateur
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="pierre.martin"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Adresse Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="pierre.martin@agriloc.fr"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Confirmer
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#15803d] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Création du compte...' : 'Créer mon compte'}</span>
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-stone-100 text-center text-sm text-stone-600">
            Déjà inscrit ?{' '}
            <Link to="/login" className="font-semibold text-[#15803d] hover:text-[#166534] hover:underline">
              Se connecter
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
