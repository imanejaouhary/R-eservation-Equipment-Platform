import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'

/**
 * Custom styled dropdown replacing native HTML <select>.
 * Works in both Light and Dark modes with keyboard Escape + click-outside support.
 */
export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select an option...',
  variant = 'default', // 'default' | 'bare' | 'compact'
  disabled = false,
  className = '',
  menuClassName = '',
  id,
}) {
  const [open, setOpen] = useState(false)
  const [alignRight, setAlignRight] = useState(false)
  const containerRef = useRef(null)

  const selectedOption = options.find((opt) => String(opt.value) === String(value))

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const triggerStyles =
    variant === 'bare'
      ? 'w-full flex items-center justify-between gap-2 text-sm font-medium text-gray-900 dark:text-white bg-transparent outline-none cursor-pointer py-0.5'
      : variant === 'compact'
      ? 'flex items-center justify-between gap-2 bg-white dark:bg-[#131D17] border border-gray-200 dark:border-white/15 hover:border-gray-300 dark:hover:border-white/25 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 outline-none cursor-pointer transition-colors'
      : 'w-full h-10 flex items-center justify-between gap-2 px-3 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#141F19] hover:border-gray-400 dark:hover:border-white/25 text-sm text-gray-900 dark:text-white outline-none focus:border-[#1B6B3A] focus:ring-2 focus:ring-[#1B6B3A]/15 cursor-pointer transition-all'

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return
          if (!open && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect()
            setAlignRight(rect.left > window.innerWidth / 2)
          }
          setOpen((prev) => !prev)
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`${triggerStyles} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <span
          className={`truncate ${
            selectedOption ? '' : 'text-gray-400 dark:text-gray-500'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={14}
          className={`text-gray-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#1B6B3A] dark:text-emerald-400' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className={`absolute ${alignRight ? 'right-0' : 'left-0'} w-max min-w-full max-w-[280px] mt-1.5 max-h-64 overflow-y-auto z-50 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#131D17] shadow-xl py-1 ${menuClassName}`}
        >
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value)
            return (
              <li key={String(opt.value)}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`w-full px-3 py-2 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EDF7F0] dark:bg-emerald-950/60 text-[#1B6B3A] dark:text-emerald-300 font-semibold'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="whitespace-nowrap">{opt.label}</span>
                  {isSelected && (
                    <Check
                      size={14}
                      className="text-[#1B6B3A] dark:text-emerald-400 shrink-0"
                    />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
