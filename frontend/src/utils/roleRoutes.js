// Centralized role helpers, labels, and dashboard routing for USER, AGENCY, and ADMIN.

export const ROLE_LABELS = {
  USER: 'Member',
  AGENCY: 'Agency',
  ADMIN: 'Administrator',
};

export function normalizeRole(role) {
  const cleaned = String(role || 'USER')
    .replace('ROLE_', '')
    .trim()
    .toUpperCase();
  if (cleaned === 'ADMIN' || cleaned === 'AGENCY' || cleaned === 'USER') {
    return cleaned;
  }
  return 'USER';
}

export function getDashboardPathForRole(role) {
  switch (normalizeRole(role)) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'AGENCY':
      return '/agency/dashboard';
    default:
      return '/dashboard';
  }
}
