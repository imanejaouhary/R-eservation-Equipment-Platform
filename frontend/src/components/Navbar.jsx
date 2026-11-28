import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Tractor, User, Users, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { currentUser, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
      isActive
        ? 'bg-[#f0fdf4] text-[#15803d] font-semibold'
        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to={isAuthenticated ? '/profile' : '/login'} className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#15803d] flex items-center justify-center text-white shadow-sm">
            <Tractor className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-stone-900">AgriLoc</span>
        </Link>

        {/* Center Navigation */}
        {isAuthenticated && (
          <nav className="flex items-center gap-1 sm:gap-2">
            <NavLink to="/profile" className={navLinkClass}>
              <User className="w-4 h-4" />
              <span>Mon Profil</span>
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/users" className={navLinkClass}>
                <Users className="w-4 h-4" />
                <span>Utilisateurs</span>
              </NavLink>
            )}
          </nav>
        )}

        {/* Right Side Auth / User Controls */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-stone-50 border border-stone-200">
                <div className="w-7 h-7 rounded-full bg-[#15803d] text-white text-xs font-bold flex items-center justify-center uppercase">
                  {currentUser?.firstName?.[0] || currentUser?.username?.[0] || 'U'}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-xs font-semibold text-stone-900">
                    {currentUser?.firstName} {currentUser?.lastName}
                  </p>
                  <p className="text-[11px] text-[#15803d] font-medium flex items-center gap-1">
                    {isAdmin && <ShieldCheck className="w-3 h-3" />}
                    {currentUser?.role}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium text-stone-700 bg-white border border-stone-200 hover:bg-stone-50 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors"
              >
                Connexion
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] transition-colors shadow-sm"
              >
                Inscription
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
