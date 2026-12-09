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

const BOOKED_STORAGE_KEY = 'agriloc-booked-equipments';

function getBookedStorageKey() {
  try {
    const rawUser = localStorage.getItem('currentUser');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.id) return `${BOOKED_STORAGE_KEY}:${parsed.id}`;
    }
  } catch {
    // ignore storage errors
  }
  return `${BOOKED_STORAGE_KEY}:guest`;
}

export function getBookedEquipmentIds() {
  try {
    const raw = localStorage.getItem(getBookedStorageKey());
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(String);
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function markEquipmentBooked(id) {
  if (id === undefined || id === null) return;
  const list = getBookedEquipmentIds();
  const key = String(id);
  if (!list.includes(key)) {
    try {
      localStorage.setItem(getBookedStorageKey(), JSON.stringify([...list, key]));
    } catch {
      // ignore storage errors
    }
  }
}

export function isEquipmentBooked(id) {
  if (id === undefined || id === null) return false;
  return getBookedEquipmentIds().includes(String(id));
}

const CUSTOM_IMAGES_KEY = 'agriloc-equipment-images';

export function getCustomEquipmentImage(id) {
  if (id === undefined || id === null) return '';
  try {
    const raw = localStorage.getItem(CUSTOM_IMAGES_KEY);
    if (raw) {
      const map = JSON.parse(raw);
      return map?.[String(id)] || '';
    }
  } catch {
    // ignore storage errors
  }
  return '';
}

export function saveCustomEquipmentImage(id, dataUrl) {
  if (id === undefined || id === null) return;
  try {
    const raw = localStorage.getItem(CUSTOM_IMAGES_KEY);
    const map = raw ? JSON.parse(raw) : {};
    if (dataUrl) {
      map[String(id)] = dataUrl;
    } else {
      delete map[String(id)];
    }
    localStorage.setItem(CUSTOM_IMAGES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}
