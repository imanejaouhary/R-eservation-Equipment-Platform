const STORAGE_KEY = 'agriloc-equipment-approvals';

export function getEquipmentApprovalsMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function getEquipmentApproval(id) {
  if (id === undefined || id === null) return { status: 'APPROVED', reason: '' };
  const map = getEquipmentApprovalsMap();
  return map[String(id)] || { status: 'APPROVED', reason: '' };
}

export function setEquipmentApproval(id, status, reason = '') {
  if (id === undefined || id === null) return;
  const map = getEquipmentApprovalsMap();
  map[String(id)] = {
    status,
    reason,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function isEquipmentApproved(id) {
  const entry = getEquipmentApproval(id);
  return entry.status === 'APPROVED';
}
