import { useState, useEffect, useRef } from 'react'
import Layout from '../../components/Layout'
import { equipmentApi } from '../../api/equipmentApi'
import { saveCustomEquipmentImage, getCustomEquipmentImage, getEquipmentApproval, setEquipmentApproval } from '../../utils/equipmentApprovals'
import { readAndCompressImage } from '../../utils/imageUpload'
import { useAuth } from '../../context/AuthContext'
import { normalizeRole } from '../../utils/roleRoutes'
import {
  Tractor,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  DollarSign,
  MapPin,
  Image as ImageIcon,
  Upload,
  Tag,
  Info,
  Sliders,
  ShieldAlert,
  Edit3,
  Gauge,
  Calendar,
  Zap,
} from 'lucide-react'

// Backend enums strictly matching EquipmentCategory.java and EquipmentStatus.java
const BACKEND_CATEGORIES = [
  { value: 'TRACTOR', label: 'Tractor' },
  { value: 'HARVESTER', label: 'Combine harvester' },
  { value: 'SEEDER', label: 'Seed drill' },
  { value: 'PLOW', label: 'Plough' },
  { value: 'IRRIGATION', label: 'Irrigation system' },
  { value: 'SPRAYER', label: 'Sprayer' },
  { value: 'TRAILER', label: 'Trailer' },
  { value: 'OTHER', label: 'Other equipment' },
]

const BACKEND_STATUSES = [
  { value: 'OPERATIONAL', label: 'Operational' },
  { value: 'MAINTENANCE', label: 'Under maintenance' },
  { value: 'OUT_OF_SERVICE', label: 'Out of service' },
]

const VALID_CATEGORY_VALUES = new Set(BACKEND_CATEGORIES.map((c) => c.value))
const VALID_STATUS_VALUES = new Set(BACKEND_STATUSES.map((s) => s.value))

// Strict validation helper for positive safe integer (number or valid numeric string)
function parsePositiveSafeInteger(val) {
  if (val === null || val === undefined || typeof val === 'boolean' || val === '') {
    return null
  }
  if (typeof val !== 'number' && typeof val !== 'string') {
    return null
  }
  const str = String(val).trim()
  if (!/^\d+$/.test(str)) {
    return null
  }
  const num = Number(str)
  if (Number.isSafeInteger(num) && num > 0) {
    return num
  }
  return null
}

export default function EditEquipment({
  equipmentId = null,
  ownerId = null,
  onSuccess = null,
  onCancel = null,
  standalone = true,
}) {
  const { currentUser, syncCurrentUser } = useAuth()
  const userRole = normalizeRole(currentUser?.role)
  const agencyStatus = currentUser?.agencyVerificationStatus ?? 'PENDING'
  const isAgencyRestricted = userRole === 'AGENCY' && agencyStatus !== 'VERIFIED'

  const validEquipmentId = parsePositiveSafeInteger(equipmentId)
  const validOwnerId = parsePositiveSafeInteger(ownerId)

  useEffect(() => {
    syncCurrentUser?.()
  }, [syncCurrentUser])

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'TRACTOR',
    pricePerDay: '',
    location: '',
    imageUrl: '',
    horsePower: '',
    year: '',
    instantBook: false,
    status: 'OPERATIONAL',
    isAvailable: true,
  })
  const [initialOptionalNumbers, setInitialOptionalNumbers] = useState({
    horsePower: null,
    year: null,
  })

  const [initialLoading, setInitialLoading] = useState(true)
  const [isLoadedReady, setIsLoadedReady] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [ownershipDenied, setOwnershipDenied] = useState(false)
  const [successUpdated, setSuccessUpdated] = useState(null)

  // Image preview state management: 'idle' | 'loading' | 'loaded' | 'error'
  const [imagePreviewStatus, setImagePreviewStatus] = useState('idle')

  // Asynchronous load effect with cancellation guard
  useEffect(() => {
    let isCancelled = false

    // 1. Reset state whenever equipmentId or ownerId changes
    setInitialLoading(true)
    setIsLoadedReady(false)
    setLoadError(null)
    setOwnershipDenied(false)
    setServerError(null)
    setSuccessUpdated(null)
    setFieldErrors({})
    setImagePreviewStatus('idle')

    if (!validEquipmentId) {
      setLoadError('Invalid equipment ID. A positive integer is required.')
      setInitialLoading(false)
      return
    }

    if (!validOwnerId) {
      setOwnershipDenied(true)
      setInitialLoading(false)
      return
    }

    const fetchData = async () => {
      try {
        const res = await equipmentApi.getEquipmentById(validEquipmentId)
        if (isCancelled) return

        const eq = res.data
        if (!eq) {
          setLoadError(`Equipment #${validEquipmentId} was not found.`)
          setInitialLoading(false)
          return
        }

        // Ownership verification
        const eqOwnerId = parsePositiveSafeInteger(eq.ownerId)
        if (eqOwnerId !== validOwnerId) {
          setOwnershipDenied(true)
          setInitialLoading(false)
          return
        }

        // Validate and sanitize category and status against backend enums
        const safeCategory = VALID_CATEGORY_VALUES.has(eq.category)
          ? eq.category
          : 'TRACTOR'

        const safeStatus = VALID_STATUS_VALUES.has(eq.status)
          ? eq.status
          : 'OPERATIONAL'

        const initialImageUrl = getCustomEquipmentImage(eq.id) || eq.imageUrl || ''

        setFormData({
          name: eq.name || '',
          description: eq.description || '',
          category: safeCategory,
          pricePerDay: eq.pricePerDay != null ? String(eq.pricePerDay) : '',
          location: eq.location || '',
          imageUrl: initialImageUrl,
          horsePower: eq.horsePower != null ? String(eq.horsePower) : '',
          year: eq.year != null ? String(eq.year) : '',
          instantBook: Boolean(eq.instantBook),
          status: safeStatus,
          isAvailable: safeStatus === 'OPERATIONAL' ? Boolean(eq.isAvailable) : false,
        })
        setInitialOptionalNumbers({
          horsePower: eq.horsePower ?? null,
          year: eq.year ?? null,
        })

        if (initialImageUrl.trim()) {
          setImagePreviewStatus('loading')
        } else {
          setImagePreviewStatus('idle')
        }

        setIsLoadedReady(true)
      } catch (err) {
        if (isCancelled) return
        const msg =
          err.response?.data?.message ||
          (typeof err.response?.data === 'string' ? err.response.data : null) ||
          err.message ||
          `Unable to retrieve machinery details for #${validEquipmentId}.`
        setLoadError(msg)
      } finally {
        if (!isCancelled) {
          setInitialLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      isCancelled = true
    }
  }, [validEquipmentId, validOwnerId])

  // Field change handler
  const handleChange = (e) => {
    if (successUpdated) return

    const { name, value, type, checked } = e.target

    if (name === 'imageUrl') {
      if (value.trim()) {
        setImagePreviewStatus('loading')
      } else {
        setImagePreviewStatus('idle')
      }
    }

    if (name === 'status') {
      const isOp = value === 'OPERATIONAL'
      setFormData((prev) => ({
        ...prev,
        status: value,
        // Rule: if not OPERATIONAL, isAvailable MUST be false
        isAvailable: isOp ? prev.isAvailable : false,
      }))
    } else if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }))
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }))
    }

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev }
        delete copy[name]
        return copy
      })
    }
    setServerError(null)
  }

  // Client validation matching EquipmentRequestDTO
  const validateForm = () => {
    const errors = {}

    // @NotBlank, @Size(max = 120)
    if (!formData.name.trim()) {
      errors.name = 'Equipment name is required'
    } else if (formData.name.trim().length > 120) {
      errors.name = 'Name must not exceed 120 characters'
    }

    // @Size(max = 2000)
    if (formData.description && formData.description.length > 2000) {
      errors.description = 'Description must not exceed 2000 characters'
    }

    // @NotNull category + enum membership check
    if (!formData.category || !VALID_CATEGORY_VALUES.has(formData.category)) {
      errors.category = 'A valid equipment category must be selected'
    }

    // @NotNull status + enum membership check
    if (!formData.status || !VALID_STATUS_VALUES.has(formData.status)) {
      errors.status = 'A valid equipment status must be selected'
    }

    // @NotNull, @DecimalMin("0.01"), @Digits(integer = 8, fraction = 2)
    const priceNum = parseFloat(formData.pricePerDay)
    if (formData.pricePerDay === '' || formData.pricePerDay === null || isNaN(priceNum)) {
      errors.pricePerDay = 'Daily rental price is required'
    } else if (priceNum < 0.01) {
      errors.pricePerDay = 'Price per day must be at least 0.01 DH'
    } else if (!/^\d{1,8}(\.\d{1,2})?$/.test(String(formData.pricePerDay).trim())) {
      errors.pricePerDay = 'Invalid price format (max 8 integer digits, up to 2 decimal places)'
    }

    // @Size(max = 150)
    if (formData.location && formData.location.length > 150) {
      errors.location = 'Location must not exceed 150 characters'
    }

    if (formData.imageUrl && !formData.imageUrl.startsWith('data:image/') && formData.imageUrl.length > 500) {
      errors.imageUrl = 'Image URL must not exceed 500 characters'
    }

    // @Positive Integer (Java Integer: 1..2147483647)
    const hpRaw = String(formData.horsePower ?? '').trim()
    if (hpRaw !== '') {
      if (!/^\d+$/.test(hpRaw)) {
        errors.horsePower = 'Horsepower must be a positive whole number'
      } else {
        const hpNum = Number(hpRaw)
        if (!Number.isSafeInteger(hpNum) || hpNum < 1 || hpNum > 2147483647) {
          errors.horsePower = 'Horsepower must be between 1 and 2,147,483,647 hp'
        }
      }
    }

    // @Min(1900), @Max(2100)
    const yearRaw = String(formData.year ?? '').trim()
    if (yearRaw !== '') {
      if (!/^\d+$/.test(yearRaw)) {
        errors.year = 'Manufacturing year must be a valid integer'
      } else {
        const yearNum = Number(yearRaw)
        if (!Number.isSafeInteger(yearNum) || yearNum < 1900 || yearNum > 2100) {
          errors.year = 'Manufacturing year must be between 1900 and 2100'
        }
      }
    }

    // Rule: Non-operational cannot be available
    if (formData.status !== 'OPERATIONAL' && formData.isAvailable) {
      errors.isAvailable = 'An equipment under maintenance or out of service cannot be marked available for rental'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Submit handler (PUT /api/equipments/{id})
  const handleSubmit = async (e) => {
    e.preventDefault()

    // Safety guard: block if currently submitting, already succeeded, loading is incomplete, or agency restricted
    if (submitting || successUpdated || !isLoadedReady || isAgencyRestricted) return

    if (!validEquipmentId || !validOwnerId || ownershipDenied) {
      setServerError('Update blocked: You do not have permission to modify this machinery.')
      return
    }

    if (!validateForm()) return

    setSubmitting(true)
    setServerError(null)

    try {
      const rawImageUrl = formData.imageUrl.trim()
      const isDataUrl = rawImageUrl.startsWith('data:image/')
      const wasRejected = getEquipmentApproval(validEquipmentId).status === 'REJECTED'
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        category: formData.category,
        pricePerDay: parseFloat(formData.pricePerDay),
        location: formData.location.trim(),
        imageUrl: isDataUrl ? '' : rawImageUrl,
        horsePower: String(formData.horsePower ?? '').trim() !== '' ? Number(String(formData.horsePower).trim()) : null,
        year: String(formData.year ?? '').trim() !== '' ? Number(String(formData.year).trim()) : null,
        instantBook: Boolean(formData.instantBook),
        status: formData.status,
        isAvailable: wasRejected ? false : formData.status === 'OPERATIONAL' ? Boolean(formData.isAvailable) : false,
        ownerId: validOwnerId,
      }

      const res = await equipmentApi.updateEquipment(validEquipmentId, payload)
      const updated = res.data
      saveCustomEquipmentImage(validEquipmentId, isDataUrl ? rawImageUrl : '')
      if (wasRejected) {
        setEquipmentApproval(validEquipmentId, 'PENDING', '')
      }

      // Sync form state with real persisted backend values (respecting null-preserving numeric fields)
      if (updated) {
        setFormData((prev) => ({
          ...prev,
          name: updated.name ?? prev.name,
          description: updated.description ?? '',
          category: VALID_CATEGORY_VALUES.has(updated.category) ? updated.category : prev.category,
          pricePerDay: updated.pricePerDay != null ? String(updated.pricePerDay) : prev.pricePerDay,
          location: updated.location ?? '',
          imageUrl: updated.imageUrl ?? '',
          horsePower: updated.horsePower != null ? String(updated.horsePower) : '',
          year: updated.year != null ? String(updated.year) : '',
          instantBook: Boolean(updated.instantBook),
          status: VALID_STATUS_VALUES.has(updated.status) ? updated.status : prev.status,
          isAvailable: updated.status === 'OPERATIONAL' ? Boolean(updated.isAvailable) : false,
        }))
        setInitialOptionalNumbers({
          horsePower: updated.horsePower ?? null,
          year: updated.year ?? null,
        })
      }

      setSuccessUpdated(updated)

      // Single execution of onSuccess upon successful modification
      if (onSuccess) {
        onSuccess(updated)
      }
    } catch (err) {
      const respData = err.response?.data
      if (respData?.details && typeof respData.details === 'object') {
        setFieldErrors(respData.details)
        setServerError(respData.message || 'Please correct the validation errors below.')
      } else {
        const msg =
          respData?.message ||
          (typeof respData === 'string' ? respData : null) ||
          err.message ||
          'Failed to update equipment details.'
        setServerError(msg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  // Handle closing after success without invoking onSuccess again
  const handleDoneDismiss = () => {
    if (onCancel) {
      onCancel()
    } else {
      window.history.back()
    }
  }

  // Content block
  const formContent = (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* ── TOP NAVIGATION / BACK ── */}
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            if (onCancel) onCancel()
            else window.history.back()
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-[#1B6B3A] dark:hover:text-emerald-400 transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back to fleet</span>
        </button>

        <div className="flex items-center gap-2">
          {validEquipmentId && (
            <span className="text-xs bg-gray-100 text-gray-700 border border-gray-200 px-2.5 py-1 rounded-full font-mono font-medium">
              Equipment #{validEquipmentId}
            </span>
          )}
          {validOwnerId && (
            <span className="text-xs bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 px-2.5 py-1 rounded-full font-medium">
              Agency Owner #{validOwnerId}
            </span>
          )}
        </div>
      </div>

      {/* ── CARD ── */}
      <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
        {/* Header Banner */}
        <div className="p-6 sm:p-8 border-b border-gray-100 bg-gradient-to-r from-[#1B6B3A]/5 dark:from-emerald-900/20 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#EDF7F0] text-[#1B6B3A] dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-2xs">
              <Edit3 size={24} />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-gray-900">
                Edit Equipment Details
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                Update machinery specifications, daily pricing, operational state and general rental availability.
              </p>
            </div>
          </div>
        </div>

        {/* ── INITIAL LOADING STATE ── */}
        {initialLoading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="animate-spin text-[#1B6B3A] dark:text-emerald-400" size={36} />
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-3">
              Loading machinery details…
            </p>
          </div>
        )}

        {/* ── LOAD ERROR STATE ── */}
        {!initialLoading && loadError && (
          <div className="m-6 p-5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 flex items-start gap-3 text-xs">
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-bold text-sm">Failed to load equipment</h3>
              <p className="mt-1">{loadError}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                // Trigger re-fetch
                setInitialLoading(true)
                setLoadError(null)
              }}
              className="text-xs font-semibold underline hover:text-red-900 dark:hover:text-red-200 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* ── OWNERSHIP DENIED STATE ── */}
        {!initialLoading && ownershipDenied && (
          <div className="m-6 p-6 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 flex items-start gap-3.5 text-xs">
            <ShieldAlert size={22} className="shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
            <div>
              <div className="font-bold text-sm text-amber-900 dark:text-amber-100">
                Ownership Verification Required
              </div>
              <p className="mt-1 text-amber-800 dark:text-amber-200/90 leading-relaxed">
                You do not have permission to modify this machinery. Either your agency identity (<code className="font-mono bg-white/70 dark:bg-black/30 px-1 py-0.5 rounded">ownerId: {String(ownerId)}</code>) is missing or this equipment is registered to a different owner.
              </p>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => {
                    if (onCancel) onCancel()
                    else window.history.back()
                  }}
                  className="bg-white border border-amber-300 dark:border-amber-700 hover:bg-amber-100/50 dark:hover:bg-amber-900/40 text-amber-900 dark:text-amber-100 text-xs font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  Return to my fleet
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── AGENCY VERIFICATION RESTRICTION BANNER ── */}
        {!initialLoading && !ownershipDenied && isAgencyRestricted && (
          <div className="m-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 flex items-start gap-3 text-xs">
            <ShieldAlert size={18} className="shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
            <div>
              <div className="font-bold text-sm text-amber-900 dark:text-amber-100">
                {agencyStatus === 'SUSPENDED'
                  ? 'Agency account suspended'
                  : 'Agency pending administrator approval'}
              </div>
              <p className="mt-1 text-amber-800 dark:text-amber-200/90 leading-relaxed">
                {agencyStatus === 'SUSPENDED'
                  ? 'Your agency account is currently suspended. Editing equipment details is disabled.'
                  : 'Your agency is awaiting administrator verification. Editing equipment details will be enabled once approved.'}
              </p>
            </div>
          </div>
        )}

        {/* ── SUCCESS BANNER ── */}
        {successUpdated && (
          <div className="m-6 p-5 rounded-xl bg-[#EDF7F0] border border-emerald-200 dark:border-emerald-800/70 text-[#1B6B3A] dark:text-emerald-300 flex items-start justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-sm">
                  Equipment successfully updated!
                </div>
                <p className="mt-1 text-emerald-900 dark:text-emerald-200">
                  Modifications for <span className="font-semibold">{successUpdated.name}</span> (#{successUpdated.id}) have been saved.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDoneDismiss}
              className="bg-[#1B6B3A] hover:bg-[#15572F] text-white px-3.5 py-2 rounded-xl font-semibold text-xs transition-colors shrink-0 cursor-pointer shadow-2xs"
            >
              Done
            </button>
          </div>
        )}

        {/* ── SERVER ERROR BANNER ── */}
        {serverError && (
          <div className="m-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 flex items-start gap-2.5 text-xs">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">{serverError}</span>
            </div>
          </div>
        )}

        {/* ── FORM ── */}
        {!initialLoading && !loadError && !ownershipDenied && isLoadedReady && (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
            {/* Section: General Info */}
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-1.5">
                <Info size={14} className="text-[#1B6B3A]" />
                General information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Equipment Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    maxLength={120}
                    placeholder="e.g. John Deere 6R 155 Tractor"
                    className={`w-full bg-[#F6F7F2] border rounded-xl px-3.5 py-2.5 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-colors ${
                      fieldErrors.name
                        ? 'border-red-400 bg-red-50/30 dark:bg-red-950/30'
                        : 'border-gray-200/90 focus:border-[#1B6B3A] focus:bg-white dark:focus:bg-[#131D17]'
                    }`}
                    disabled={submitting || Boolean(successUpdated)}
                  />
                  <div className="flex items-center justify-between mt-1 text-[11px]">
                    {fieldErrors.name ? (
                      <span className="text-red-600 font-medium">{fieldErrors.name}</span>
                    ) : (
                      <span className="text-gray-400">Clear and descriptive title</span>
                    )}
                    <span className="text-gray-400">{formData.name.length}/120</span>
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <Tag size={13} className="text-gray-400" />
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className={`w-full bg-[#F6F7F2] border rounded-xl px-3.5 py-2.5 text-sm font-medium text-gray-900 outline-none transition-colors cursor-pointer ${
                      fieldErrors.category
                        ? 'border-red-400 bg-red-50/30 dark:bg-red-950/30'
                        : 'border-gray-200/90 focus:border-[#1B6B3A] focus:bg-white dark:focus:bg-[#131D17]'
                    }`}
                    disabled={submitting || Boolean(successUpdated)}
                  >
                    {BACKEND_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.category && (
                    <span className="text-red-600 text-[11px] font-medium block mt-1">
                      {fieldErrors.category}
                    </span>
                  )}
                </div>

                {/* Price Per Day */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <DollarSign size={13} className="text-gray-400" />
                    Price Per Day (DH) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">
                      DH
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      name="pricePerDay"
                      value={formData.pricePerDay}
                      onChange={handleChange}
                      placeholder="250.00"
                      className={`w-full bg-[#F6F7F2] border rounded-xl pl-3.5 pr-11 py-2.5 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-colors ${
                        fieldErrors.pricePerDay
                          ? 'border-red-400 bg-red-50/30 dark:bg-red-950/30'
                          : 'border-gray-200/90 focus:border-[#1B6B3A] focus:bg-white dark:focus:bg-[#131D17]'
                      }`}
                      disabled={submitting || Boolean(successUpdated)}
                    />
                  </div>
                  {fieldErrors.pricePerDay ? (
                    <span className="text-red-600 text-[11px] font-medium block mt-1">
                      {fieldErrors.pricePerDay}
                    </span>
                  ) : (
                    <span className="text-gray-400 text-[11px] block mt-1">
                      Base rental price per 24 hours
                    </span>
                  )}
                </div>

                {/* Location */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <MapPin size={13} className="text-gray-400" />
                    Farm / Depot Location
                  </label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    maxLength={150}
                    placeholder="e.g. Chartres, Eure-et-Loir (28000)"
                    className={`w-full bg-[#F6F7F2] border rounded-xl px-3.5 py-2.5 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-colors ${
                      fieldErrors.location
                        ? 'border-red-400 bg-red-50/30 dark:bg-red-950/30'
                        : 'border-gray-200/90 focus:border-[#1B6B3A] focus:bg-white dark:focus:bg-[#131D17]'
                    }`}
                    disabled={submitting || Boolean(successUpdated)}
                  />
                  <div className="flex items-center justify-between mt-1 text-[11px]">
                    {fieldErrors.location ? (
                      <span className="text-red-600 font-medium">{fieldErrors.location}</span>
                    ) : (
                      <span className="text-gray-400">City, postal code or geographic region</span>
                    )}
                    <span className="text-gray-400">{formData.location.length}/150</span>
                  </div>
                </div>

                {/* Description */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    maxLength={2000}
                    placeholder="Detail machine specifications, maintenance history, compatible attachments, guidance systems..."
                    className={`w-full bg-[#F6F7F2] border rounded-xl px-3.5 py-2.5 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-colors ${
                      fieldErrors.description
                        ? 'border-red-400 bg-red-50/30 dark:bg-red-950/30'
                        : 'border-gray-200/90 focus:border-[#1B6B3A] focus:bg-white dark:focus:bg-[#131D17]'
                    }`}
                    disabled={submitting || Boolean(successUpdated)}
                  />
                  <div className="flex items-center justify-between mt-1 text-[11px]">
                    {fieldErrors.description ? (
                      <span className="text-red-600 font-medium">{fieldErrors.description}</span>
                    ) : (
                      <span className="text-gray-400">Up to 2000 characters</span>
                    )}
                    <span className="text-gray-400">{formData.description.length}/2000</span>
                  </div>
                </div>

                {/* Horsepower */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <Gauge size={13} className="text-gray-400" />
                    Engine Power (hp)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="2147483647"
                    name="horsePower"
                    value={formData.horsePower}
                    onChange={handleChange}
                    placeholder="e.g. 155"
                    className={`w-full bg-[#F6F7F2] border rounded-xl px-3.5 py-2.5 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-colors ${
                      fieldErrors.horsePower
                        ? 'border-red-400 bg-red-50/30 dark:bg-red-950/30'
                        : 'border-gray-200/90 focus:border-[#1B6B3A] focus:bg-white dark:focus:bg-[#131D17]'
                    }`}
                    disabled={submitting || Boolean(successUpdated)}
                  />
                  {fieldErrors.horsePower ? (
                    <span className="text-red-600 text-[11px] font-medium block mt-1">
                      {fieldErrors.horsePower}
                    </span>
                  ) : initialOptionalNumbers.horsePower != null && String(formData.horsePower).trim() === '' ? (
                    <span className="text-amber-700 dark:text-amber-400 text-[11px] block mt-1">
                      Leaving blank preserves the existing value ({initialOptionalNumbers.horsePower} hp) on the server.
                    </span>
                  ) : (
                    <span className="text-gray-400 text-[11px] block mt-1">
                      Optional positive integer (hp)
                    </span>
                  )}
                </div>

                {/* Manufacturing Year */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <Calendar size={13} className="text-gray-400" />
                    Manufacturing Year
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1900"
                    max="2100"
                    name="year"
                    value={formData.year}
                    onChange={handleChange}
                    placeholder="e.g. 2022"
                    className={`w-full bg-[#F6F7F2] border rounded-xl px-3.5 py-2.5 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-colors ${
                      fieldErrors.year
                        ? 'border-red-400 bg-red-50/30 dark:bg-red-950/30'
                        : 'border-gray-200/90 focus:border-[#1B6B3A] focus:bg-white dark:focus:bg-[#131D17]'
                    }`}
                    disabled={submitting || Boolean(successUpdated)}
                  />
                  {fieldErrors.year ? (
                    <span className="text-red-600 text-[11px] font-medium block mt-1">
                      {fieldErrors.year}
                    </span>
                  ) : initialOptionalNumbers.year != null && String(formData.year).trim() === '' ? (
                    <span className="text-amber-700 dark:text-amber-400 text-[11px] block mt-1">
                      Leaving blank preserves the existing value ({initialOptionalNumbers.year}) on the server.
                    </span>
                  ) : (
                    <span className="text-gray-400 text-[11px] block mt-1">
                      Optional year between 1900 and 2100
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Section: Status & Availability */}
            <div className="pt-4 border-t border-gray-100">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-1.5">
                <Sliders size={14} className="text-[#1B6B3A]" />
                Operational status &amp; general availability
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Status */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full bg-[#F6F7F2] border border-gray-200/90 rounded-xl px-3.5 py-2.5 text-sm font-medium text-gray-900 outline-none focus:border-[#1B6B3A] focus:bg-white dark:focus:bg-[#131D17] transition-colors cursor-pointer"
                    disabled={submitting || Boolean(successUpdated)}
                  >
                    {BACKEND_STATUSES.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                  <span className="text-gray-400 text-[11px] block mt-1">
                    Non-operational status automatically flags general availability as inactive.
                  </span>
                </div>

                {/* isAvailable Toggle */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    General Rental Availability
                  </label>
                  <div
                    className={`p-3 rounded-xl border flex items-center justify-between ${
                      formData.status !== 'OPERATIONAL'
                        ? 'bg-gray-100 border-gray-200/90 opacity-70'
                        : 'bg-[#F6F7F2] border-gray-200/90'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-gray-800">
                        Open for Rental Listing
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {formData.status !== 'OPERATIONAL'
                          ? 'Disabled: Machine is not operational'
                          : formData.isAvailable
                          ? 'Listed as generally available for rental'
                          : 'Flagged as unavailable for rental'}
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      name="isAvailable"
                      checked={formData.isAvailable}
                      onChange={handleChange}
                      disabled={submitting || formData.status !== 'OPERATIONAL' || Boolean(successUpdated)}
                      className="w-5 h-5 accent-[#1B6B3A] rounded cursor-pointer disabled:cursor-not-allowed"
                    />
                  </div>
                  {fieldErrors.isAvailable && (
                    <span className="text-red-600 text-[11px] font-medium block mt-1">
                      {fieldErrors.isAvailable}
                    </span>
                  )}
                </div>

                {/* instantBook Toggle (Metadata only) */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <Zap size={13} className="text-amber-500" />
                    Instant Book Preference (Metadata Only)
                  </label>
                  <div className="p-3 rounded-xl border bg-[#F6F7F2] border-gray-200/90 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-gray-800">
                        Mark as Instant Book Eligible
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        Stored as catalog metadata only — does not change the reservation approval or booking workflow.
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      name="instantBook"
                      checked={formData.instantBook}
                      onChange={handleChange}
                      disabled={submitting || Boolean(successUpdated)}
                      className="w-5 h-5 accent-[#1B6B3A] rounded cursor-pointer disabled:cursor-not-allowed shrink-0"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section: Image URL & Preview */}
            <div className="pt-4 border-t border-gray-100">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-1.5">
                <ImageIcon size={14} className="text-[#1B6B3A]" />
                Machinery photo
              </h2>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Image URL or Upload Photo
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      name="imageUrl"
                      value={formData.imageUrl.startsWith('data:image/') ? '' : formData.imageUrl}
                      onChange={handleChange}
                      placeholder={
                        formData.imageUrl.startsWith('data:image/')
                          ? 'Uploaded photo attached (or paste an HTTPS URL to replace)'
                          : 'https://images.unsplash.com/... or https://your-cdn.com/tractor.jpg'
                      }
                      className={`flex-1 bg-[#F6F7F2] border rounded-xl px-3.5 py-2.5 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-colors ${
                        fieldErrors.imageUrl
                          ? 'border-red-400 bg-red-50/30 dark:bg-red-950/30'
                          : 'border-gray-200/90 focus:border-[#1B6B3A] focus:bg-white dark:focus:bg-[#131D17]'
                      }`}
                      disabled={submitting || Boolean(successUpdated)}
                    />
                    <label
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#1B6B3A]/30 bg-[#EDF7F0] text-[#1B6B3A] hover:bg-[#dff1e4] transition-colors shrink-0 cursor-pointer ${
                        submitting || Boolean(successUpdated) ? 'opacity-50 pointer-events-none' : ''
                      }`}
                    >
                      <Upload size={14} />
                      Upload photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0]
                          e.target.value = ''
                          if (!file) return
                          try {
                            const dataUrl = await readAndCompressImage(file)
                            setFormData((prev) => ({ ...prev, imageUrl: dataUrl }))
                            setImagePreviewStatus('loaded')
                            setFieldErrors((prev) => {
                              const copy = { ...prev }
                              delete copy.imageUrl
                              return copy
                            })
                          } catch {
                            setServerError('Unable to process the selected image.')
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="flex items-center justify-between mt-1 text-[11px]">
                    {fieldErrors.imageUrl ? (
                      <span className="text-red-600 font-medium">{fieldErrors.imageUrl}</span>
                    ) : (
                      <span className="text-gray-400">
                        Upload a photo from your device or paste a direct HTTPS link.
                      </span>
                    )}
                    {formData.imageUrl.startsWith('data:image/') ? (
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                        className="text-red-600 hover:underline font-medium cursor-pointer"
                      >
                        Remove photo
                      </button>
                    ) : (
                      <span className="text-gray-400">{formData.imageUrl.length}/500</span>
                    )}
                  </div>
                </div>

                {/* Live Preview Box */}
                {formData.imageUrl.trim() && (
                  <div className="rounded-xl border border-gray-200/90 p-3 bg-gray-50 flex items-center gap-4">
                    <div className="w-24 h-20 rounded-lg overflow-hidden bg-gray-200 shrink-0 border border-gray-200 relative">
                      {imagePreviewStatus === 'loading' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
                          <Loader2 size={16} className="animate-spin text-gray-400" />
                        </div>
                      )}

                      {imagePreviewStatus === 'error' ? (
                        <div className="w-full h-full flex flex-col items-center justify-center text-[10px] text-gray-400 p-1 text-center bg-gray-100">
                          <AlertCircle size={14} className="text-amber-500 mb-0.5" />
                          Invalid link
                        </div>
                      ) : (
                        <img
                          src={formData.imageUrl.trim()}
                          alt="Preview"
                          className={`w-full h-full object-cover transition-opacity duration-200 ${
                            imagePreviewStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                          }`}
                          onLoad={() => setImagePreviewStatus('loaded')}
                          onError={() => setImagePreviewStatus('error')}
                        />
                      )}
                    </div>

                    <div className="text-xs text-gray-600">
                      <div className="font-semibold text-gray-800">
                        Live image preview
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        {imagePreviewStatus === 'loaded' && 'Image loaded successfully.'}
                        {imagePreviewStatus === 'loading' && 'Verifying and loading image…'}
                        {imagePreviewStatus === 'error' && 'Could not load image from this URL. Please verify the link.'}
                        {imagePreviewStatus === 'idle' && 'Enter a link to preview.'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── SUBMIT / ACTIONS FOOTER ── */}
            <div className="pt-6 border-t border-gray-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  if (onCancel) onCancel()
                  else window.history.back()
                }}
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl border border-gray-200/90 hover:bg-gray-50 dark:hover:bg-[#19261E] text-gray-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting || isAgencyRestricted || Boolean(successUpdated) || !isLoadedReady}
                className="bg-[#1B6B3A] hover:bg-[#15572F] disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold px-6 py-2.5 rounded-xl transition-all shadow-xs inline-flex items-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Saving changes…</span>
                  </>
                ) : (
                  <>
                    <Tractor size={16} />
                    <span>Save changes</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )

  if (!standalone) {
    return formContent
  }

  return <Layout>{formContent}</Layout>
}
