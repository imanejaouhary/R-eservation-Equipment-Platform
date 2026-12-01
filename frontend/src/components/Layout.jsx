import { useState, useMemo } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Plus, Menu, X, Sun, Moon, LogOut, ShieldCheck, LayoutDashboard } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes'

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { currentUser, isAuthenticated, logout } = useAuth()
  const role = isAuthenticated ? normalizeRole(currentUser.role) : null
  const canManageEquipments = role === 'AGENCY' || role === 'ADMIN'
  const isAdmin = role === 'ADMIN'
  const dashboardPath = isAuthenticated ? getDashboardPathForRole(role) : '/login'

  const navItems = useMemo(() => {
    if (!isAuthenticated) {
      return []
    }
    if (role === 'ADMIN') {
      return [
        { type: 'link', to: '/admin/dashboard', label: 'Admin Dashboard' },
        { type: 'link', to: '/admin/users', label: 'Users' },
        { type: 'link', to: '/equipments/manage', label: 'Equipments' },
        { type: 'link', to: '/explore', label: 'Explore' },
      ]
    }
    if (role === 'AGENCY') {
      return [
        { type: 'link', to: '/agency/dashboard', label: 'Dashboard' },
        { type: 'link', to: '/equipments/manage', label: 'My equipments' },
        { type: 'link', to: '/explore', label: 'Explore' },
      ]
    }
    return [
      { type: 'link', to: '/dashboard', label: 'Dashboard' },
      { type: 'link', to: '/explore', label: 'Explore' },
      { type: 'link', to: '/my-reservations', label: 'My bookings' },
      { type: 'link', to: '/my-payments', label: 'My payments' },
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

          {/* Center Nav */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            {navItems.map((item) =>
              item.type === 'link' ? (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                    isActive(item.to)
                      ? 'bg-[#EDF7F0] text-[#1B6B3A] font-semibold'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100/70'
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className="px-3.5 py-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100/70 transition-colors"
                >
                  {item.label}
                </a>
              )
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            {canManageEquipments && (
              <button
                onClick={() => navigate('/equipments/manage')}
                className="hidden sm:inline-flex items-center gap-1.5 bg-white hover:bg-gray-50 text-gray-800 border border-gray-200/90 text-xs font-semibold px-3.5 py-2 rounded-xl transition-all shadow-2xs cursor-pointer"
              >
                <Plus size={14} className="text-[#1B6B3A]" />
                Gérer les équipements
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10 rounded-full transition-colors cursor-pointer"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
            </button>

            <button
              className="relative p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full ring-2 ring-white dark:ring-[#131D17]" />
            </button>

            {currentUser ? (
              <div className="flex items-center gap-2">
                <Link
                  to={dashboardPath}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#EDF7F0] text-[#1B6B3A] hover:bg-emerald-100 transition-colors"
                >
                  {isAdmin ? <ShieldCheck size={14} /> : <LayoutDashboard size={14} />}
                  Dashboard
                </Link>
                <Link
                  to="/profile"
                  title="My profile"
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-gray-50 border border-gray-200 hover:border-[#1B6B3A]/40 transition-colors"
                >
                  <span className="w-6 h-6 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center text-[11px] font-bold">
                    {userInitials}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold text-gray-800">
                    {currentUser.firstName || currentUser.username}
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
            {canManageEquipments && (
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
          <span>© 2025 AgriLoc · Machinery sharing for farmers</span>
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
