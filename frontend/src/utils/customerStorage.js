export const CUSTOMER_STORAGE_KEY = 'kst_customer';
export const LEGACY_PHONE_KEY = 'kst_last_phone';
export const CUSTOMER_UPDATED_EVENT = 'kst-customer-updated';

export function normalizeCustomerPhone(value = '') {
  return String(value).replace(/\D/g, '').slice(0, 11);
}

export function getSavedCustomer() {
  try {
    const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.phone) {
        return {
          phone: normalizeCustomerPhone(parsed.phone),
          name: String(parsed.name || '').trim(),
          lastArea: String(parsed.lastArea || '').trim(),
          lastAddress: String(parsed.lastAddress || '').trim(),
          completedOrders: Number(parsed.completedOrders || 0),
        };
      }
    }
    const legacyPhone = normalizeCustomerPhone(
      localStorage.getItem(LEGACY_PHONE_KEY) || ''
    );
    if (legacyPhone) {
      return {
        phone: legacyPhone,
        name: '',
        lastArea: '',
        lastAddress: '',
        completedOrders: 0,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function saveCustomer(data) {
  if (!data || !data.phone) return null;
  const cleanPhone = normalizeCustomerPhone(data.phone);
  if (!cleanPhone) return null;

  const existing = getSavedCustomer();
  const next = {
    phone: cleanPhone,
    name:
      data.name !== undefined
        ? String(data.name || '').trim()
        : existing?.name || '',
    lastArea:
      data.lastArea !== undefined
        ? String(data.lastArea || '').trim()
        : existing?.lastArea || '',
    lastAddress:
      data.lastAddress !== undefined
        ? String(data.lastAddress || '').trim()
        : existing?.lastAddress || '',
    completedOrders:
      data.completedOrders !== undefined
        ? Number(data.completedOrders || 0)
        : existing?.completedOrders || 0,
  };

  try {
    localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem(LEGACY_PHONE_KEY, cleanPhone);
    window.dispatchEvent(
      new CustomEvent(CUSTOMER_UPDATED_EVENT, { detail: next })
    );
  } catch {
    // Ignore storage write errors
  }
  return next;
}

export function clearSavedCustomer() {
  try {
    localStorage.removeItem(CUSTOMER_STORAGE_KEY);
    localStorage.removeItem(LEGACY_PHONE_KEY);
    window.dispatchEvent(
      new CustomEvent(CUSTOMER_UPDATED_EVENT, { detail: null })
    );
  } catch {
    // Ignore storage remove errors
  }
}

export function getCustomerInitial(customer) {
  const name = customer?.name?.trim();
  if (!name) return '';
  return name.charAt(0).toUpperCase();
}
