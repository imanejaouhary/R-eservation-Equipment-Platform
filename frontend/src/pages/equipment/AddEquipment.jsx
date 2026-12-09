import { useState, useEffect, useRef } from 'react'
import Layout from '../../components/Layout'
import { equipmentApi } from '../../api/equipmentApi'
import { setEquipmentApproval, saveCustomEquipmentImage } from '../../utils/equipmentApprovals'
import { readAndCompressImage } from '../../utils/imageUpload'
import { toast } from 'sonner'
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

// Strict validation helper for ownerId: positive safe integer only
function isValidOwnerId(id) {
  if (id === null || id === undefined || typeof id === 'boolean' || id === '') {
    return false
  }
  const num = Number(id)
  return Number.isSafeInteger(num) && num > 0
}

export default function AddEquipment({
  ownerId = null,
  onSuccess = null,
  onCancel = null,
  standalone = true,
}) {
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

  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState(null)
  const [successCreated, setSuccessCreated] = useState(null)
  const [imagePreviewError, setImagePreviewError] = useState(false)

  const { currentUser, syncCurrentUser } = useAuth()
  const userRole = normalizeRole(currentUser?.role)
  const agencyStatus = currentUser?.agencyVerificationStatus ?? 'PENDING'
  const isAgencyRestricted = userRole === 'AGENCY' && agencyStatus !== 'VERIFIED'
  const isOwnerValid = isValidOwnerId(ownerId)

  useEffect(() => {
    syncCurrentUser?.()
  }, [syncCurrentUser])

  // Field change handler
  const handleChange = (e) => {
    // If equipment has already been created, block editing until "Add another" is pressed
    if (successCreated) return

    const { name, value, type, checked } = e.target

    if (name === 'imageUrl') {
      setImagePreviewError(false)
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

    // Clear specific field error when user types
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev }
        delete copy[name]
        return copy
      })
    }
    setServerError(null)
  }

  // Client validation matching EquipmentRequestDTO constraints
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

    // @NotNull category
    if (!formData.category) {
      errors.category = 'Category is required'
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

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Strict submission guard: block if loading, already successfully created, or ownerId invalid
    if (loading || successCreated || isAgencyRestricted) {
      return
    }

    if (!isOwnerValid) {
      setServerError('Creation blocked: No valid agency identity (ownerId) was provided. A positive safe integer is required.')
      return
    }

    if (!validateForm()) {
      return
    }

    setLoading(true)
    setServerError(null)

    try {
      const rawImageUrl = formData.imageUrl.trim()
      const isDataUrl = rawImageUrl.startsWith('data:image/')
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        category: formData.category,
        pricePerDay: parseFloat(formData.pricePerDay),
        location: formData.location.trim() || null,
        imageUrl: isDataUrl ? null : rawImageUrl || null,
        horsePower: String(formData.horsePower ?? '').trim() !== '' ? Number(String(formData.horsePower).trim()) : null,
        year: String(formData.year ?? '').trim() !== '' ? Number(String(formData.year).trim()) : null,
        instantBook: Boolean(formData.instantBook),
        status: formData.status,
        isAvailable: false,
        ownerId: Number(ownerId),
      }

      const res = await equipmentApi.createEquipment(payload)
      const created = res.data

      if (created?.id) {
        setEquipmentApproval(created.id, 'PENDING')
        if (isDataUrl) {
          saveCustomEquipmentImage(created.id, rawImageUrl)
        }
      }
      toast.info('Machine submitted! Waiting for Admin approval before publishing.')

      setSuccessCreated(created)

      if (onSuccess) {
        onSuccess(created)
      }
    } catch (err) {
      const respData = err.response?.data
      if (respData?.details && typeof respData.details === 'object') {
        // Backend FieldErrors map
        setFieldErrors(respData.details)
        setServerError(respData.message || 'Please correct the validation errors below.')
      } else {
        const msg =
          respData?.message ||
          (typeof respData === 'string' ? respData : null) ||
          err.message ||
          'Failed to register the equipment on the backend.'
        setServerError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const fileInputRef = useRef(null)

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await readAndCompressImage(file)
      setFormData((prev) => ({ ...prev, imageUrl: dataUrl }))
      setImagePreviewError(false)
      setFieldErrors((prev) => {
        const copy = { ...prev }
        delete copy.imageUrl
        return copy
      })
    } catch (err) {
      toast.error(err.message || 'Unable to process image file.')
    }
  }

  const handleResetForm = () => {
    setFormData({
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
    setFieldErrors({})
    setServerError(null)
    setSuccessCreated(null)
    setImagePreviewError(false)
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

        {isOwnerValid && (
          <span className="text-xs bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 px-2.5 py-1 rounded-full font-medium">
            Agency Owner #{ownerId}
          </span>
        )}
      </div>

      {/* ── FORM CARD ── */}
      <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
        {/* Header Banner */}
        <div className="p-6 sm:p-8 border-b border-gray-100 bg-gradient-to-r from-[#1B6B3A]/5 dark:from-emerald-900/20 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#EDF7F0] text-[#1B6B3A] dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-2xs">
              <Tractor size={24} />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-gray-900">
                Register New Equipment
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                Add an agricultural machine to your rental catalog with general availability status and daily rates.
              </p>
            </div>
          </div>
        </div>

        {/* ── BLOCKER: OWNER ID INVALID / MISSING ── */}
        {!isOwnerValid && (
          <div className="m-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 flex items-start gap-3 text-xs">
            <ShieldAlert size={18} className="shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
            <div>
              <div className="font-bold text-sm text-amber-900 dark:text-amber-100">
                Authentication Required to Register Machinery
              </div>
              <p className="mt-1 text-amber-800 dark:text-amber-200/90 leading-relaxed">
                Equipment creation is restricted to verified agricultural agencies. An authentic positive safe integer <code className="font-mono bg-white/70 dark:bg-black/30 px-1 py-0.5 rounded">ownerId</code> is required (<code className="font-mono bg-white/70 dark:bg-black/30 px-1 py-0.5 rounded">current: {String(ownerId)}</code>). Submission is blocked until your agency profile is linked via the User module.
              </p>
            </div>
          </div>
        )}

        {/* ── BLOCKER: AGENCY NOT VERIFIED ── */}
        {isOwnerValid && isAgencyRestricted && (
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
                  ? 'Your agency account is currently suspended. Creating new equipment is disabled.'
                  : 'Your agency is awaiting administrator verification. You will be able to register new equipment once approved.'}
              </p>
            </div>
          </div>
        )}

        {/* ── SUCCESS BANNER ── */}
        {successCreated && (
          <div className="m-6 p-5 rounded-xl bg-[#EDF7F0] border border-emerald-200 dark:border-emerald-800/70 text-[#1B6B3A] dark:text-emerald-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-sm">
                  Equipment successfully registered!
                </div>
                <p className="mt-1 text-emerald-900 dark:text-emerald-200">
                  <span className="font-semibold">{successCreated.name}</span> has been stored in PostgreSQL with ID <span className="font-mono font-bold">#{successCreated.id}</span> at {successCreated.pricePerDay} DH/day.
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">
                  Further submission is locked. Click &quot;Add another machine&quot; to reset the form, or return to your fleet.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={() => {
                  if (onCancel) onCancel()
                  else window.history.back()
                }}
                className="bg-white border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 px-3.5 py-2 rounded-xl font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
              >
                Back to fleet
              </button>
              <button
                type="button"
                onClick={handleResetForm}
                className="bg-[#1B6B3A] hover:bg-[#15572F] text-white px-3.5 py-2 rounded-xl font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
              >
                Add another machine
              </button>
            </div>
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
                  disabled={loading || !isOwnerValid || Boolean(successCreated)}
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
                  disabled={loading || !isOwnerValid || Boolean(successCreated)}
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
                    disabled={loading || !isOwnerValid || Boolean(successCreated)}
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
                  disabled={loading || !isOwnerValid || Boolean(successCreated)}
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
                  disabled={loading || !isOwnerValid || Boolean(successCreated)}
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
                  disabled={loading || !isOwnerValid || Boolean(successCreated)}
                />
                {fieldErrors.horsePower ? (
                  <span className="text-red-600 text-[11px] font-medium block mt-1">
                    {fieldErrors.horsePower}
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
                  disabled={loading || !isOwnerValid || Boolean(successCreated)}
                />
                {fieldErrors.year ? (
                  <span className="text-red-600 text-[11px] font-medium block mt-1">
                    {fieldErrors.year}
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
                  disabled={loading || !isOwnerValid || Boolean(successCreated)}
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
                        ? 'Listed as available for farmer inquiries'
                        : 'Currently hidden from rental search results'}
                    </div>
                  </div>

                  <input
                    type="checkbox"
                    name="isAvailable"
                    checked={formData.isAvailable}
                    onChange={handleChange}
                    disabled={loading || !isOwnerValid || formData.status !== 'OPERATIONAL' || Boolean(successCreated)}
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
                    disabled={loading || !isOwnerValid || Boolean(successCreated)}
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
                    disabled={loading || !isOwnerValid || Boolean(successCreated)}
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading || !isOwnerValid || Boolean(successCreated)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#1B6B3A]/30 bg-[#EDF7F0] text-[#1B6B3A] hover:bg-[#dff1e4] transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Upload size={14} />
                    Upload photo
                  </button>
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
                    {!imagePreviewError ? (
                      <img
                        src={formData.imageUrl.trim()}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={() => setImagePreviewError(true)}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[10px] text-gray-400 p-1 text-center">
                        <AlertCircle size={14} className="text-amber-500 mb-0.5" />
                        Invalid link
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-gray-600">
                    <div className="font-semibold text-gray-800">
                      Live image preview
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      {!imagePreviewError
                        ? 'Image resolved successfully.'
                        : 'Could not load image from this URL. Please verify the link.'}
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
              disabled={loading}
              className="px-5 py-2.5 rounded-xl border border-gray-200/90 hover:bg-gray-50 dark:hover:bg-[#19261E] text-gray-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || !isOwnerValid || isAgencyRestricted || Boolean(successCreated)}
              className="bg-[#1B6B3A] hover:bg-[#15572F] disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold px-6 py-2.5 rounded-xl transition-all shadow-xs inline-flex items-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Saving equipment…</span>
                </>
              ) : (
                <>
                  <Tractor size={16} />
                  <span>Register equipment</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )

  if (!standalone) {
    return formContent
  }

  return <Layout>{formContent}</Layout>
}
