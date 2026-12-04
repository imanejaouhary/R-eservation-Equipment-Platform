import { Link } from 'react-router-dom'
import { Sun, Moon, Star, ShieldCheck, ArrowUpRight } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function AuthShell({
  headline = 'Powering every harvest, on demand.',
  quote = '“Booked a John Deere 6R in 90 seconds when our tractor broke down mid-harvest. Delivered to the field the same afternoon.”',
  author = 'Pierre Martin',
  authorRole = 'Cereal Farmer · Chartres',
  topRightText,
  topRightLink,
  topRightLabel,
  wide = false,
  children,
}) {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#090F0B] transition-colors duration-200">
      {/* ── LEFT: Full-Bleed Editorial Photo Canvas ── */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative overflow-hidden bg-[#0D2617] flex-col justify-between p-10 xl:p-14 text-white">
        {/* Full-bleed photography */}
        <img
          src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1600&q=85"
          alt="Agricultural machinery at golden hour"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
        />
        {/* Editorial gradient scrim for crisp legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#07190E] via-[#0A2314]/60 to-[#07190E]/50" />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
              <span className="font-display font-extrabold text-white text-base">A</span>
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight text-white">
              AgriLoc
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-white/80 hover:text-white bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full transition-all"
          >
            Explore fleet
            <ArrowUpRight size={13} />
          </Link>
        </div>

        {/* Bottom Editorial Story & Social Proof */}
        <div className="relative z-10 max-w-lg space-y-6">
          <h1 className="font-display text-3xl xl:text-4xl font-extrabold leading-[1.12] tracking-tight text-white">
            {headline}
          </h1>

          {/* Frosted Glass Testimonial */}
          <div className="bg-white/[0.08] backdrop-blur-xl border border-white/15 rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center gap-1 mb-2.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} size={13} className="text-amber-400 fill-amber-400" />
              ))}
              <span className="ml-2 text-[11px] font-medium text-emerald-200/90">
                Verified booking
              </span>
            </div>

            <p className="text-sm text-white/90 leading-relaxed font-normal">
              {quote}
            </p>

            <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-500/25 border border-emerald-300/30 flex items-center justify-center text-xs font-bold text-emerald-100">
                  {author
                    .split(' ')
                    .map((p) => p[0])
                    .join('')}
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">{author}</div>
                  <div className="text-[11px] text-white/65">{authorRole}</div>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-200/80">
                <ShieldCheck size={14} className="text-emerald-300" />
                <span>3,200+ machines</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── RIGHT: Pure Minimalist Form Surface ── */}
      <div className="lg:col-span-7 xl:col-span-6 flex flex-col justify-between px-5 sm:px-10 py-6 bg-white dark:bg-[#090F0B]">
        {/* Top Utility Bar */}
        <div className="flex items-center justify-between lg:justify-end gap-3">
          <Link to="/" className="lg:hidden inline-flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#1B6B3A] flex items-center justify-center text-white font-display font-bold text-sm">
              A
            </div>
            <span className="font-display font-extrabold text-lg text-[#1B6B3A] dark:text-emerald-400">
              AgriLoc
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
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
                  className="font-semibold text-gray-900 dark:text-white bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 px-3.5 py-2 rounded-full transition-colors"
                >
                  {topRightLabel}
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Centered Form Area */}
        <div className="my-auto py-8 flex justify-center">
          <div className={`w-full ${wide ? 'max-w-[560px]' : 'max-w-[400px]'}`}>
            {children}
          </div>
        </div>

        {/* Bottom Minimal Footer */}
        <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500 pt-4">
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
