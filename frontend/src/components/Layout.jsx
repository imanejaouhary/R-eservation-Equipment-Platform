import { useState, useMemo, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, Sun, Moon, LogOut, Flag } from 'lucide-react'
import NotificationsBell from './NotificationsBell'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes'
import { getUnreadReclamationCount } from '../pages/AdminReclamationsPage'

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState('')
  const [unreadReclamations, setUnreadReclamations] = useState(0)
  const location = useLocation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { currentUser, isAuthenticated, logout } = useAuth()

  useEffect(() => {
    const syncAvatar = () => {
      try {
        setAvatarUrl(
          localStorage.getItem(`agriloc-avatar-${currentUser?.id || 'guest'}`) || ''
        )
      } catch {
        setAvatarUrl('')
      }
    }
    syncAvatar()
    window.addEventListener('agriloc-avatar-updated', syncAvatar)
    return () => window.removeEventListener('agriloc-avatar-updated', syncAvatar)
  }, [currentUser?.id])

  useEffect(() => {
    const syncReclamations = () => {
      setUnreadReclamations(getUnreadReclamationCount(currentUser))
    }
    syncReclamations()
    window.addEventListener('agriloc-reclamations-updated', syncReclamations)
    window.addEventListener('storage', syncReclamations)
    return () => {
      window.removeEventListener('agriloc-reclamations-updated', syncReclamations)
      window.removeEventListener('storage', syncReclamations)
    }
  }, [currentUser, location.pathname])
  const role = isAuthenticated ? normalizeRole(currentUser.role) : null
  const isVerifiedAgencyOrAdmin =
    role === 'ADMIN' || (role === 'AGENCY' && currentUser?.agencyVerificationStatus === 'VERIFIED')
  const dashboardPath = isAuthenticated ? getDashboardPathForRole(role) : '/login'

  const navItems = useMemo(() => {
    if (!isAuthenticated) {
      return []
    }
    if (role === 'ADMIN') {
      return [
        { type: 'link', to: '/admin/dashboard', label: 'Admin Dashboard' },
        { type: 'link', to: '/admin/users', label: 'Users' },
        { type: 'link', to: '/admin/approvals', label: 'Approvals' },
        { type: 'link', to: '/admin/reclamations', label: 'Reclamations' },
      ]
    }
    if (role === 'AGENCY') {
      return [
        { type: 'link', to: '/agency/dashboard', label: 'Dashboard' },
        { type: 'link', to: '/equipments/manage', label: 'My equipments' },
      ]
    }
    return [
      { type: 'link', to: '/dashboard', label: 'Dashboard' },
      { type: 'link', to: '/explore', label: 'Explore' },
      { type: 'link', to: '/my-reservations', label: 'My bookings' },
      { type: 'link', to: '/my-payments', label: 'My payments' },
      { type: 'link', to: '/favorites', label: 'Favorites' },
    ]
  }, [isAuthenticated, role])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const userInitials =
    `${currentUser?.firstName?.[0] || ''}${currentUser?.lastName?.[0] || ''}`.toUpperCase() ||
    currentUser?.username?.[0]?.toUpperCase() ||
    'U'

  const isActive = (path) => location.pathname === path

  return (
    <div className="min-h-screen bg-[#F6F7F2] flex flex-col">
      {/* ── NAVBAR ── */}
      <header className="bg-white/95 backdrop-blur-md border-b border-gray-200/80 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to={dashboardPath} className="flex items-center shrink-0 group">
            <img
              src="/agriloc-logo.png"
              alt="AgriLoc"
              style={{ height: 'auto', maxHeight: '40px', maxWidth: '150px', objectFit: 'contain' }}
              className="transition-opacity group-hover:opacity-85"
            />
          </Link>

          {/* Center Pill Nav */}
          {navItems.length > 0 && (
            <nav className="hidden md:flex items-center gap-1 p-1 rounded-full bg-gray-100/90 dark:bg-[#0D1411] border border-gray-200/80 dark:border-white/[0.08] text-[13px] font-medium">
              {navItems.map((item) =>
                item.type === 'link' ? (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-4 py-1.5 rounded-full transition-all ${
                      isActive(item.to)
                        ? 'bg-white dark:bg-[#222E28] text-gray-900 dark:text-white font-semibold shadow-xs'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.href}
                    href={item.href}
                    className="px-4 py-1.5 rounded-full text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-all"
                  >
                    {item.label}
                  </a>
                )
              )}
            </nav>
          )}

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10 rounded-full transition-colors cursor-pointer"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
            </button>

            {(role === 'USER' || role === 'AGENCY') && (
              <Link
                to="/reclamations"
                title={
                  unreadReclamations > 0
                    ? `${unreadReclamations} nouvelle(s) réponse(s) de l'admin`
                    : 'Signaler un problème / Réclamation'
                }
                aria-label="Réclamations"
                className={`relative p-2 rounded-full transition-colors ${
                  isActive('/reclamations')
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'text-gray-500 hover:text-amber-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10'
                }`}
              >
                <Flag size={18} />
                {unreadReclamations > 0 && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-orange-500 ring-2 ring-white dark:ring-[#0D1411]"
                    aria-hidden="true"
                  />
                )}
              </Link>
            )}

            <NotificationsBell />

            {currentUser ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  title="Profile & settings"
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-gray-50 border border-gray-200 hover:border-[#1B6B3A]/40 transition-colors"
                >
                  <span className="w-6 h-6 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center text-[11px] font-bold overflow-hidden">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      userInitials
                    )}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold text-gray-800">
                    Profile
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 border border-gray-200 transition-colors cursor-pointer"
                >
                  <LogOut size={14} />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#1B6B3A] hover:bg-[#15572F] transition-colors shadow-xs"
                >
                  Sign up
                </Link>
              </div>
            )}

            <button
              className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 flex flex-col gap-1 text-sm font-medium">
            {navItems.map((item) =>
              item.type === 'link' ? (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2 rounded-lg ${
                    isActive(item.to) ? 'bg-[#EDF7F0] text-[#1B6B3A] font-semibold' : 'text-gray-700'
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-gray-700"
                >
                  {item.label}
                </a>
              )
            )}
            {isVerifiedAgencyOrAdmin && (
              <Link
                to="/agency/equipments/new"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-[#1B6B3A] font-semibold"
              >
                + Add equipment
              </Link>
            )}
            {currentUser && (
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2 rounded-lg ${
                  isActive('/profile') ? 'bg-[#EDF7F0] text-[#1B6B3A] font-semibold' : 'text-gray-700'
                }`}
              >
                My profile
              </Link>
            )}
          </div>
        )}
      </header>

      {/* ── MAIN CONTENT ── */}
      <main className="flex-1">{children}</main>

      {/* ── FOOTER ── */}
      <footer className="bg-white border-t border-gray-200/80 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
          <span>© 2026 AgriLoc · Machinery sharing for farmers</span>
          <div className="flex items-center gap-5">
            <a href="#" className="hover:text-[#1B6B3A] transition-colors">Help centre</a>
            <a href="#" className="hover:text-[#1B6B3A] transition-colors">Owner guarantee</a>
            <a href="#" className="hover:text-[#1B6B3A] transition-colors">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
