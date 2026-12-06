import { Link, useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { useFavorites } from '../context/FavoritesContext'
import { isEquipmentBooked } from '../utils/equipmentApprovals'
import { CATEGORY_LABELS, getEquipmentImage } from '../data/equipmentAssets'
import { Heart, MapPin, Tractor, ArrowRight } from 'lucide-react'

export default function FavoritesPage() {
  const { favorites, removeFavorite } = useFavorites()
  const navigate = useNavigate()

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
          <div>
            <h1 className="font-display text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Saved machines
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
              {favorites.length === 0
                ? 'Machines you save with the heart icon appear here.'
                : `${favorites.length} machine${favorites.length > 1 ? 's' : ''} saved for quick booking`}
            </p>
          </div>

          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-[#1B6B3A] hover:bg-[#15572F] text-white transition-colors self-start sm:self-auto"
          >
            <Tractor size={15} />
            Explore machines
          </Link>
        </div>

        {/* Empty State */}
        {favorites.length === 0 ? (
          <div className="bg-white dark:bg-[#111A15] rounded-lg border border-gray-200 dark:border-white/10 p-12 text-center">
            <Heart className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <h2 className="font-display text-base font-bold text-gray-900 dark:text-white">
              No saved machines yet
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 mb-5 max-w-sm mx-auto">
              Tap the heart icon on any tractor, harvester, or implement in Explore to save it here.
            </p>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="px-4 py-2 rounded-md bg-[#1B6B3A] hover:bg-[#15572F] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Browse catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {favorites.map((eq) => (
              <article
                key={eq.id}
                className="bg-white dark:bg-[#111A15] rounded-lg border border-gray-200 dark:border-white/10 hover:border-[#1B6B3A]/60 transition-colors overflow-hidden flex flex-col"
              >
                <div
                  onClick={() => navigate(`/equipments/${eq.id}`)}
                  className="relative h-44 bg-gray-100 dark:bg-white/5 overflow-hidden cursor-pointer"
                >
                  <img
                    src={getEquipmentImage(eq)}
                    alt={eq.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeFavorite(eq.id)
                    }}
                    aria-label="Remove from favorites"
                    title="Remove from favorites"
                    className="absolute top-3 right-3 w-8 h-8 rounded-md bg-white/95 dark:bg-[#111A15]/90 flex items-center justify-center shadow-xs hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Heart size={15} className="text-rose-500 fill-rose-500" />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-medium uppercase tracking-wider text-gray-400">
                          {CATEGORY_LABELS[eq.category] || eq.category}
                        </span>
                        <h3
                          onClick={() => navigate(`/equipments/${eq.id}`)}
                          className="font-display font-bold text-gray-900 dark:text-white text-sm mt-0.5 hover:text-[#1B6B3A] dark:hover:text-emerald-400 cursor-pointer"
                        >
                          {eq.name}
                        </h3>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-display font-bold text-gray-900 dark:text-white text-sm">
                          {eq.pricePerDay?.toLocaleString()} DH
                        </div>
                        <div className="text-[11px] text-gray-400">/ day</div>
                      </div>
                    </div>

                    <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-2">
                      <MapPin size={12} className="shrink-0" />
                      <span className="truncate">{eq.location || 'Nearby farm'}</span>
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-gray-100 dark:border-white/10 flex items-center justify-between">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {eq.horsePower ? `${eq.horsePower} HP` : eq.status || 'Operational'}
                    </span>
                    {eq.isAvailable === false || isEquipmentBooked(eq.id) ? (
                      <span className="text-xs font-semibold text-red-500 dark:text-red-400 cursor-not-allowed">
                        Reserved
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate(`/equipments/${eq.id}`)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B3A] dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Reserve
                        <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}
