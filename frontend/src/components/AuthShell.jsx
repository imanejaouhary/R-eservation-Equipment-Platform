import { Link } from 'react-router-dom'
import { Check, Sparkles, Sun, Moon, ShieldCheck, ArrowRight } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function AuthShell({
  badge = 'Harvest Season 2025',
  headline = 'Reserve the right machine, right when your fields need it.',
  subtitle = 'Join 18,000+ farmers and agricultural agencies sharing verified tractors, harvesters, and implements.',
  topRightText,
  topRightLink,
  topRightLabel,
  wide = false,
  children,
}) {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="min-h-screen bg-[#F6F7F2] dark:bg-[#0B120E] flex flex-col transition-colors duration-200">
      {/* Minimal Top Bar */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center shrink-0 group">
          <img
            src="/agriloc-logo.png"
            alt="AgriLoc"
            style={{ height: 'auto', maxHeight: '38px', maxWidth: '145px', objectFit: 'contain' }}
            className="transition-opacity group-hover:opacity-85"
          />
        </Link>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 text-gray-500 hover:text-gray-800 hover:bg-white dark:text-gray-300 dark:hover:bg-white/10 rounded-full transition-colors cursor-pointer"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
          </button>

          {topRightLink && (
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              {topRightText && (
                <span className="hidden sm:inline text-gray-500 dark:text-gray-400">
                  {topRightText}
                </span>
              )}
              <Link
                to={topRightLink}
                className="inline-flex items-center gap-1.5 font-semibold text-[#1B6B3A] dark:text-emerald-400 bg-white dark:bg-[#131D17] border border-gray-200/90 dark:border-emerald-900/50 hover:border-[#1B6B3A]/40 px-3.5 py-1.5 rounded-xl shadow-2xs transition-all"
              >
                {topRightLabel}
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Main Split Container */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-4 sm:py-8">
        <div
          className={`w-full ${
            wide ? 'max-w-6xl' : 'max-w-5xl'
          } grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch`}
        >
          {/* Left Brand Hero Panel */}
          <div className="hidden lg:flex lg:col-span-5 relative rounded-3xl bg-[#16532D] bg-gradient-to-br from-[#1F6F3D] via-[#1B5E34] to-[#103B20] p-8 xl:p-10 text-white flex-col justify-between overflow-hidden shadow-xl">
            <img
              src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1000&q=80"
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-luminosity pointer-events-none"
            />
            <div className="absolute inset-0 hero-stripes pointer-events-none" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-xs text-emerald-100 text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full border border-white/15 mb-6">
                <Sparkles size={12} className="text-amber-300" />
                {badge}
              </div>

              <h1 className="font-display text-3xl xl:text-[34px] font-extrabold leading-[1.15] tracking-tight mb-4">
                {headline}
              </h1>

              <p className="text-sm text-emerald-100/85 leading-relaxed">
                {subtitle}
              </p>
            </div>

            <div className="relative z-10 space-y-5 mt-8">
              {/* Glass Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
                  <div className="font-display text-2xl font-extrabold text-white">
                    3,200<span className="text-amber-300">+</span>
                  </div>
                  <div className="text-xs text-emerald-100/80 mt-0.5">Verified machines</div>
                </div>
                <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
                  <div className="font-display text-2xl font-extrabold text-white">
                    4.8<span className="text-emerald-200/70 text-sm font-semibold">/5</span>
                  </div>
                  <div className="text-xs text-emerald-100/80 mt-0.5">Farmer rating</div>
                </div>
              </div>

              {/* Trust bullets */}
              <div className="space-y-2.5 text-xs text-emerald-50/90">
                {[
                  'Instant booking with verified owners & agencies',
                  'Breakdown & damage insurance on every rental',
                  'Free cancellation up to 48h before pickup',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-white/15 flex items-center gap-2 text-[11px] text-emerald-100/75">
                <ShieldCheck size={15} className="text-amber-300 shrink-0" />
                <span>Protected by AgriLoc Owner &amp; Renter Guarantee</span>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7 flex items-center justify-center">
            <div className="w-full bg-white dark:bg-[#131D17] rounded-3xl border border-gray-200/90 dark:border-[#26382E] shadow-xl shadow-black/[0.03] p-6 sm:p-8 xl:p-10">
              {children}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
