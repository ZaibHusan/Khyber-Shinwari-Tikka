export const STATUS_LABELS = {
  pending: 'Received',
  confirmed: 'Confirmed',
  preparing: 'Preparing in Kitchen',
  out_for_delivery: 'Ready to Serve',
  delivered: 'Completed',
  cancelled: 'Cancelled',
};

export const ACCOUNT_TITLES = {
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank Transfer',
};

export const getTableIdFromLocation = () => {
  if (typeof window === 'undefined') return '';
  const match = window.location.pathname.match(/\/t\/([a-f0-9]{24})/i);
  if (match) return match[1];
  const qp = new URLSearchParams(window.location.search).get('table');
  return qp && /^[a-f0-9]{24}$/i.test(qp.trim()) ? qp.trim() : '';
};

export const makeRequestId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

export const codeStorageKey = (tableId, visitVersion) =>
  `kst_qr_code_${tableId}_v${visitVersion || 1}`;
