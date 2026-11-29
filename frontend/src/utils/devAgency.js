/**
 * Temporary development helper to resolve the agency ownerId for testing the Equipment module.
 *
 * Rules:
 * - Active ONLY when import.meta.env.DEV is true.
 * - In production (or when import.meta.env.DEV is falsy), returns null unconditionally.
 * - Reads EXCLUSIVELY from import.meta.env.VITE_DEV_AGENCY_OWNER_ID.
 * - Validates the identifier as a strictly positive safe integer.
 * - Returns null if the variable is missing, empty, or invalid.
 * - Does NOT use any default fallback ID (e.g. no hardcoded ID).
 *
 * Future User module integration:
 * When Khadija integrates AuthContext / useAuth(), this function can be replaced
 * by extracting user.id from the authenticated user having the AGENCY role.
 */
export function getEffectiveAgencyOwnerId() {
  if (!import.meta.env.DEV) {
    return null
  }

  const rawValue = import.meta.env.VITE_DEV_AGENCY_OWNER_ID
  if (rawValue === null || rawValue === undefined || typeof rawValue === 'boolean') {
    return null
  }

  const str = String(rawValue).trim()
  if (!/^\d+$/.test(str)) {
    return null
  }

  const num = Number(str)
  if (Number.isSafeInteger(num) && num > 0) {
    return num
  }

  return null
}
