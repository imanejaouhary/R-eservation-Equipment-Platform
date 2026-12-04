import { Link } from 'react-router-dom'
import { Sun, Moon, ArrowUpRight } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function AuthShell({
  headline = 'Powering every harvest, on demand.',
  subtitle = 'Direct machinery sharing between verified farmers and agricultural agencies across the region.',
  topRightText,
  topRightLink,
  topRightLabel,
  wide = false,
  children,
}) {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#090F0B] transition-colors duration-200">
      {/* ── LEFT: Centered Editorial Canvas ── */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative overflow-hidden bg-[#0D2617] flex-col p-10 xl:p-14 text-white">
        {/* Full-bleed photography */}
        <img
          src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1600&q=85"
          alt="Agricultural field"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#081C10]/70" />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-white text-[#0D2617] flex items-center justify-center font-display font-extrabold text-sm">
              A
            </div>
            <span className="font-display font-extrabold text-lg tracking-tight text-white">
              AgriLoc
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-white/80 hover:text-white border-b border-white/30 pb-0.5 transition-colors"
          >
            Explore fleet
            <ArrowUpRight size={13} />
          </Link>
        </div>

        {/* Centered Headline & Clean Stats */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4">
          <div className="max-w-md space-y-6">
            <h1 className="font-display text-3xl xl:text-4xl font-bold leading-[1.15] tracking-tight text-white">
              {headline}
            </h1>

            <p className="text-sm text-white/75 leading-relaxed">
              {subtitle}
            </p>

            <div className="w-12 h-px bg-white/30 mx-auto" />

            <div className="grid grid-cols-3 divide-x divide-white/20 pt-2">
              <div className="px-3">
                <div className="font-display text-xl font-bold text-white">3,200+</div>
                <div className="text-[11px] text-white/65 mt-0.5 uppercase tracking-wider">
                  Machines
                </div>
              </div>
              <div className="px-3">
                <div className="font-display text-xl font-bold text-white">18k+</div>
                <div className="text-[11px] text-white/65 mt-0.5 uppercase tracking-wider">
                  Farmers
                </div>
              </div>
              <div className="px-3">
                <div className="font-display text-xl font-bold text-white">4.8/5</div>
                <div className="text-[11px] text-white/65 mt-0.5 uppercase tracking-wider">
                  Rating
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Caption */}
        <div className="relative z-10 text-center text-[11px] text-white/50 tracking-wide">
          AgriLoc Equipment Network · Insurance included on every rental
        </div>
      </div>

      {/* ── RIGHT: Minimalist Form Surface ── */}
      <div className="lg:col-span-7 xl:col-span-6 flex flex-col justify-between px-5 sm:px-10 py-6 bg-white dark:bg-[#090F0B]">
        {/* Top Utility Bar */}
        <div className="flex items-center justify-between lg:justify-end gap-3">
          <Link to="/" className="lg:hidden inline-flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-[#1B6B3A] flex items-center justify-center text-white font-display font-bold text-sm">
              A
            </div>
            <span className="font-display font-extrabold text-lg text-[#1B6B3A] dark:text-emerald-400">
              AgriLoc
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
            </button>

            {topRightLink && (
              <div className="flex items-center gap-2 text-xs">
                {topRightText && (
                  <span className="hidden sm:inline text-gray-500 dark:text-gray-400">
                    {topRightText}
                  </span>
                )}
                <Link
                  to={topRightLink}
                  className="font-semibold text-gray-900 dark:text-white border border-gray-300 dark:border-white/15 hover:border-gray-900 dark:hover:border-white/40 px-3.5 py-1.5 rounded-md transition-colors"
                >
                  {topRightLabel}
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Centered Form Area */}
        <div className="my-auto py-8 flex justify-center">
          <div className={`w-full ${wide ? 'max-w-[560px]' : 'max-w-[390px]'}`}>
            {children}
          </div>
        </div>

        {/* Bottom Minimal Footer */}
        <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500 pt-4 border-t border-gray-100 dark:border-white/5">
          <span>© 2025 AgriLoc</span>
          <div className="flex items-center gap-4">
            <Link to="/admin" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
              Admin
            </Link>
            <a href="#" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
              Privacy
            </a>
            <a href="#" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
              Terms
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
