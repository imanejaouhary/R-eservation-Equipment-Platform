import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { useAuth } from './AuthContext'

const FavoritesContext = createContext({
  favorites: [],
  favoriteIds: [],
  isFavorite: () => false,
  toggleFavorite: () => {},
  removeFavorite: () => {},
})

export function FavoritesProvider({ children }) {
  const { currentUser } = useAuth()
  const storageKey = `agriloc-favorites-${currentUser?.id || 'guest'}`

  const [favorites, setFavorites] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  // Reload when user changes
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      setFavorites(raw ? JSON.parse(raw) : [])
    } catch {
      setFavorites([])
    }
  }, [storageKey])

  // Persist changes
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(favorites))
    } catch {
      // ignore storage quota errors
    }
  }, [favorites, storageKey])

  const favoriteIds = favorites.map((item) => item.id)

  const isFavorite = useCallback(
    (id) => favorites.some((item) => String(item.id) === String(id)),
    [favorites]
  )

  const toggleFavorite = useCallback((equipment) => {
    if (!equipment?.id) return
    setFavorites((prev) => {
      const exists = prev.some((item) => String(item.id) === String(equipment.id))
      if (exists) {
        toast('Removed from favorites')
        return prev.filter((item) => String(item.id) !== String(equipment.id))
      } else {
        toast.success(`${equipment.name || 'Machine'} added to favorites`)
        return [equipment, ...prev]
      }
    })
  }, [])

  const removeFavorite = useCallback((id) => {
    setFavorites((prev) => prev.filter((item) => String(item.id) !== String(id)))
    toast('Removed from favorites')
  }, [])

  return (
    <FavoritesContext.Provider
      value={{ favorites, favoriteIds, isFavorite, toggleFavorite, removeFavorite }}
    >
      {children}
    </FavoritesContext.Provider>
  )
}

export function useFavorites() {
  return useContext(FavoritesContext)
}
