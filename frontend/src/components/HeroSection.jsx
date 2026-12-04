import { useState } from 'react'
import { Search, MapPin, Calendar, Tractor } from 'lucide-react'
import CustomSelect from './CustomSelect'

const MACHINE_TYPES = [
  { value: 'ALL', label: 'All machines' },
  { value: 'TRACTOR', label: 'Tractors' },
  { value: 'HARVESTER', label: 'Combine harvesters' },
  { value: 'SEEDER', label: 'Seed drills' },
  { value: 'SPRAYER', label: 'Sprayers' },
  { value: 'BALER', label: 'Balers' },
  { value: 'PLOW', label: 'Ploughs' },
  { value: 'TRAILER', label: 'Trailers' },
]

export default function HeroSection({ onSearch, initialStartDate, initialEndDate }) {
  const [location, setLocation] = useState('Chartres, Eure-et-Loir')
  const [startDate, setStartDate] = useState(initialStartDate || '')
  const [endDate, setEndDate] = useState(initialEndDate || '')
  const [machineType, setMachineType] = useState('ALL')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (onSearch) {
      onSearch({ location, startDate, endDate, machineType })
    }
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-2">
      <div className="relative rounded-lg bg-[#16532D] px-6 sm:px-9 py-7 sm:py-9 shadow-sm">
        <div className="relative">
          {/* Top Row: Title + Stats */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-6">
            <div className="max-w-xl">
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-white leading-[1.15] tracking-tight">
                Reserve the right machine,
                <br />
                right when your fields need it.
              </h1>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-7 shrink-0 pb-0.5">
              <div>
                <div className="font-display text-white text-xl font-bold leading-none">
                  3,200+
                </div>
                <div className="text-emerald-100/75 text-xs mt-1">Machines nearby</div>
              </div>
              <div className="w-px h-7 bg-white/15" />
              <div>
                <div className="font-display text-white text-xl font-bold leading-none">
                  4.8<span className="text-emerald-200/70 text-sm font-medium">/5</span>
                </div>
                <div className="text-emerald-100/75 text-xs mt-1">From 18k farmers</div>
              </div>
            </div>
          </div>

        {/* Search Bar */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl p-1.5 shadow-xl flex flex-col lg:flex-row items-stretch lg:items-center gap-1"
        >
          {/* Farm Location */}
          <div className="flex-1 flex items-center gap-3 px-3.5 py-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-white/[0.06] transition-colors">
            <MapPin size={17} className="text-[#1B6B3A] shrink-0" />
            <div className="flex-1 min-w-0">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Farm location
              </label>
              <input
                type="text"
                placeholder="City, region or postal code"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full text-sm font-medium text-gray-900 dark:text-white placeholder-gray-400 bg-transparent outline-none truncate"
              />
            </div>
          </div>

          <div className="hidden lg:block w-px h-8 bg-gray-200 dark:bg-white/10" />

          {/* Rental Dates */}
          <div className="flex-1 flex items-center gap-3 px-3.5 py-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-white/[0.06] transition-colors">
            <Calendar size={17} className="text-[#1B6B3A] shrink-0" />
            <div className="flex-1 min-w-0">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Rental dates
              </label>
              <div className="flex items-center gap-1.5 text-sm font-medium text-gray-900 dark:text-white">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-transparent outline-none text-xs sm:text-sm text-gray-800 dark:text-gray-100 w-full cursor-pointer"
                />
                <span className="text-gray-400">–</span>
                <input
                  type="date"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-transparent outline-none text-xs sm:text-sm text-gray-800 dark:text-gray-100 w-full cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="hidden lg:block w-px h-8 bg-gray-200 dark:bg-white/10" />

          {/* Machine Type */}
          <div className="flex-1 flex items-center gap-3 px-3.5 py-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-white/[0.06] transition-colors">
            <Tractor size={17} className="text-[#1B6B3A] shrink-0" />
            <div className="flex-1 min-w-0 relative">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Machine type
              </label>
              <CustomSelect
                variant="bare"
                value={machineType}
                onChange={setMachineType}
                options={MACHINE_TYPES}
              />
            </div>
          </div>

          {/* Search Button */}
          <button
            type="submit"
            className="bg-[#DDA135] hover:bg-[#C98E24] active:scale-[0.99] text-gray-950 font-semibold text-sm px-6 py-3 rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <Search size={16} />
            Search
          </button>
        </form>
        </div>
      </div>
    </section>
  )
}
