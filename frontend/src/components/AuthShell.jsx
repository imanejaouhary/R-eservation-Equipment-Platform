import { useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Sun,
  Moon,
  ArrowUpRight,
  ChevronsDown,
  ShieldCheck,
  CalendarCheck,
  Tractor,
  Truck,
  CheckCircle2,
  ArrowUp,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const STEPS = [
  {
    num: '01',
    icon: Tractor,
    title: 'Find the exact machine',
    desc: 'Filter 3,200+ tractors, harvesters, seed drills, and sprayers by region, horsepower, and live calendar dates.',
  },
  {
    num: '02',
    icon: CalendarCheck,
    title: 'Book with built-in insurance',
    desc: 'Reserve in under 2 minutes. Every booking includes breakdown protection and free 48-hour cancellation.',
  },
  {
    num: '03',
    icon: Truck,
    title: 'Delivered right to your field',
    desc: 'Pick up locally or request direct farm delivery with an optional certified machine operator.',
  },
]

const FLEET_CATEGORIES = [
  { name: 'Tractors (80–400 HP)', count: '820+ units' },
  { name: 'Combine Harvesters', count: '270+ units' },
  { name: 'Seed Drills & Planters', count: '340+ units' },
  { name: 'Crop Sprayers', count: '310+ units' },
  { name: 'Balers & Forage', count: '220+ units' },
  { name: 'Ploughs & Trailers', count: '420+ units' },
]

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
  const scrollRef = useRef(null)

  const scrollToSection = (id) => {
    const container = scrollRef.current
    const target = document.getElementById(id)
    if (container && target) {
      container.scrollTo({ top: target.offsetTop, behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#090F0B] transition-colors duration-200">
      {/* ── LEFT: Scrollable Landing Page (Hidden Scrollbar) ── */}
      <div
        ref={scrollRef}
        className="hidden lg:block lg:col-span-5 xl:col-span-6 lg:h-screen lg:overflow-y-auto scrollbar-hide scroll-smooth bg-[#081C10] text-white"
      >
        {/* Section 1: Full-Viewport Hero */}
        <section className="relative min-h-screen flex flex-col justify-between p-10 xl:p-14 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1600&q=85"
            alt="Agricultural field"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#07190E]/72" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-md bg-[#1B6B3A] border border-emerald-400/40 text-white flex items-center justify-center font-display font-extrabold text-sm">
                A
              </div>
              <span className="font-display font-extrabold text-lg tracking-tight text-white">
                AgriLoc
              </span>
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-white/85 hover:text-white border-b border-white/30 pb-0.5 transition-colors"
            >
              Explore fleet
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {/* Centered Headline & Clean Stats */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4 my-8">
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

          {/* Prominent Bottom Scroll Cue */}
          <div className="relative z-10 flex justify-center pt-4">
            <button
              type="button"
              onClick={() => scrollToSection('landing-how')}
              className="group w-full max-w-md flex items-center justify-between gap-4 px-5 py-3.5 rounded-md bg-black/45 hover:bg-black/65 border border-white/25 hover:border-emerald-400/60 backdrop-blur-sm transition-all cursor-pointer text-left"
            >
              <div>
                <div className="text-sm sm:text-base font-bold text-white tracking-tight">
                  Scroll down to explore AgriLoc
                </div>
                <div className="text-xs text-emerald-300/90 mt-0.5">
                  How it works · Available fleet · Insurance guarantee
                </div>
              </div>
              <div className="w-10 h-10 rounded-md bg-[#1B6B3A] group-hover:bg-emerald-600 text-white flex items-center justify-center shrink-0 transition-colors">
                <ChevronsDown size={20} className="animate-bounce" />
              </div>
            </button>
          </div>
        </section>

        {/* Section 2: How AgriLoc Works */}
        <section
          id="landing-how"
          className="px-10 xl:px-14 py-16 bg-[#0B2214] border-t border-white/10"
        >
          <div className="max-w-lg mx-auto">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400 mb-2">
              How it works
            </p>
            <h2 className="font-display text-2xl font-bold text-white mb-8">
              From search to field in three steps.
            </h2>

            <div className="space-y-6">
              {STEPS.map((step) => {
                const Icon = step.icon
                return (
                  <div
                    key={step.num}
                    className="flex items-start gap-4 pb-6 border-b border-white/10 last:border-none last:pb-0"
                  >
                    <div className="w-10 h-10 rounded-md bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300 shrink-0">
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-emerald-400">{step.num}</span>
                        <h3 className="font-display text-sm font-bold text-white">
                          {step.title}
                        </h3>
                      </div>
                      <p className="text-xs text-white/70 leading-relaxed mt-1">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Section 3: Fleet Categories */}
        <section className="px-10 xl:px-14 py-16 bg-[#081C10] border-t border-white/10">
          <div className="max-w-lg mx-auto">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400 mb-2">
              Available Fleet
            </p>
            <h2 className="font-display text-2xl font-bold text-white mb-6">
              Every machine your season requires.
            </h2>

            <div className="grid grid-cols-2 gap-px bg-white/10 border border-white/10">
              {FLEET_CATEGORIES.map((cat) => (
                <div key={cat.name} className="bg-[#0B2214] p-4">
                  <div className="text-xs font-semibold text-white">{cat.name}</div>
                  <div className="text-[11px] text-emerald-400 mt-1">{cat.count}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Partner Agencies & Guarantee */}
        <section className="px-10 xl:px-14 py-16 bg-[#0B2214] border-t border-white/10">
          <div className="max-w-lg mx-auto space-y-6">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck size={16} />
              <span>Owner &amp; Renter Guarantee</span>
            </div>

            <h2 className="font-display text-2xl font-bold text-white">
              Built for farmers and agricultural agencies.
            </h2>

            <div className="space-y-3 text-xs text-white/75">
              {[
                'Verified agency profiles & inspected machinery maintenance logs',
                'Transparent daily pricing with zero hidden fees',
                'Weather-related delay rescheduling at no extra cost',
              ].map((point) => (
                <div key={point} className="flex items-center gap-2.5">
                  <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                  <span>{point}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 flex items-center justify-between border-t border-white/10 text-xs">
              <Link
                to="/"
                className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:text-emerald-200 transition-colors"
              >
                Browse live catalog
                <ArrowUpRight size={14} />
              </Link>
              <button
                type="button"
                onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1 text-white/60 hover:text-white transition-colors cursor-pointer"
              >
                Back to top
                <ArrowUp size={13} />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* ── RIGHT: Fixed Minimalist Form Surface ── */}
      <div className="lg:col-span-7 xl:col-span-6 lg:h-screen lg:overflow-y-auto scrollbar-hide flex flex-col justify-between px-5 sm:px-10 py-6 bg-white dark:bg-[#090F0B]">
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
        <div className="my-auto py-6 flex justify-center">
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
