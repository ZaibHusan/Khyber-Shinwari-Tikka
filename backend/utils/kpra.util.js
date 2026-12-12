import crypto from 'crypto';

export const KPRA_LIVE_INVOICE_URL = 'https://kpra.gov.pk/api/rims-integration';
export const KPRA_LIVE_CREDIT_NOTE_URL = 'https://kpra.gov.pk/api/kpra-credit-note';
export const KPRA_QR_BASE_URL = 'https://kpra.gov.pk/api/';

// Centralized payment method -> KPRA payment_mode & tax rate field mapping
export const PAYMENT_MODE_MAP = {
  cod: { paymentMode: 1, rateField: 'cashTaxRate', label: 'Cash' },
  card: { paymentMode: 2, rateField: 'cardTaxRate', label: 'Card' },
  easypaisa: { paymentMode: 2, rateField: 'digitalTaxRate', label: 'Easypaisa (Digital)' },
  jazzcash: { paymentMode: 2, rateField: 'digitalTaxRate', label: 'JazzCash (Digital)' },
  bank: { paymentMode: 2, rateField: 'digitalTaxRate', label: 'Bank Transfer (Digital)' },
};

export const getKpraPaymentMapping = (paymentMethod = 'cod') => {
  return PAYMENT_MODE_MAP[paymentMethod] || PAYMENT_MODE_MAP.cod;
};

const getEncryptionKey = () => {
  const secret = process.env.JWT_SECRET_KEY || 'kst_default_kpra_fallback_secret';
  return crypto.createHash('sha256').update(String(secret)).digest();
};

export const encryptSecret = (plainText = '') => {
  const raw = String(plainText || '').trim();
  if (!raw) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(raw, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
};

export const decryptSecret = (encryptedValue = '') => {
  const raw = String(encryptedValue || '').trim();
  if (!raw) return '';
  const parts = raw.split(':');
  if (parts.length !== 3) return '';
  try {
    const [ivHex, tagHex, dataHex] = parts;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
};

export const maskSecret = (plainText = '') => {
  const raw = String(plainText || '').trim();
  if (!raw) return '';
  if (raw.length <= 4) return '••••';
  return `••••${raw.slice(-4)}`;
};

// Format Date in Pakistan Standard Time as YYYY-MM-DD HH:MM:SS (required by KPRA)
export const formatKpraDateTime = (dateInput = new Date()) => {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const pktMs = d.getTime() + 5 * 60 * 60 * 1000;
  const pkt = new Date(pktMs);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pkt.getUTCFullYear()}-${pad(pkt.getUTCMonth() + 1)}-${pad(pkt.getUTCDate())} ${pad(
    pkt.getUTCHours()
  )}:${pad(pkt.getUTCMinutes())}:${pad(pkt.getUTCSeconds())}`;
};

export const buildKpraQrUrl = (posId = '', invoiceNo = '') => {
  if (!posId || !invoiceNo) return '';
  return `${KPRA_QR_BASE_URL}?pos_id=${encodeURIComponent(posId)}&invoice_no=${encodeURIComponent(
    invoiceNo
  )}`;
};

// Centralized server-side tax calculation for Web & Local orders
export const calculateOrderTax = ({
  subtotal = 0,
  discount = 0,
  deliveryFee = 0,
  paymentMethod = 'cod',
  orderChannel = 'web',
  settings = null,
}) => {
  const kpra = settings?.kpra || {};
  const creds = getActiveKpraCredentials(settings);
  const hasCredentials = Boolean(creds.posId && creds.key);
  const isChannelEnabled =
    Boolean(kpra.enabled) &&
    Boolean(kpra.verified) &&
    hasCredentials &&
    (orderChannel === 'local' ? kpra.enableLocal !== false : kpra.enableOnline !== false);

  const netFood = Math.max(0, Number(subtotal || 0) - Number(discount || 0));
  const safeDelivery = Math.max(0, Number(deliveryFee || 0));
  const mapping = getKpraPaymentMapping(paymentMethod);

  if (!isChannelEnabled) {
    return {
      applicable: false,
      paymentMode: mapping.paymentMode,
      taxMode: 'none',
      taxRate: 0,
      taxableAmount: 0,
      taxAmount: 0,
      totalAmount: Math.round((netFood + safeDelivery) * 100) / 100,
    };
  }

  const taxMode = kpra.taxMode === 'inclusive' ? 'inclusive' : 'exclusive';
  const taxRate = Math.max(0, Math.min(100, Number(kpra[mapping.rateField] ?? 0)));
  const taxDelivery = Boolean(kpra.taxDeliveryFee);
  const baseWithOptionalDelivery = netFood + (taxDelivery ? safeDelivery : 0);
  const untaxedDelivery = taxDelivery ? 0 : safeDelivery;

  if (taxRate <= 0 || baseWithOptionalDelivery <= 0) {
    return {
      applicable: true,
      paymentMode: mapping.paymentMode,
      taxMode,
      taxRate,
      taxableAmount: Math.round(baseWithOptionalDelivery * 100) / 100,
      taxAmount: 0,
      totalAmount: Math.round((netFood + safeDelivery) * 100) / 100,
    };
  }

  let taxableAmount = 0;
  let taxAmount = 0;
  let totalAmount = 0;

  if (taxMode === 'inclusive') {
    taxableAmount = Math.round((baseWithOptionalDelivery / (1 + taxRate / 100)) * 100) / 100;
    taxAmount = Math.round((baseWithOptionalDelivery - taxableAmount) * 100) / 100;
    totalAmount = Math.round((baseWithOptionalDelivery + untaxedDelivery) * 100) / 100;
  } else {
    taxableAmount = Math.round(baseWithOptionalDelivery * 100) / 100;
    taxAmount = Math.round(((taxableAmount * taxRate) / 100) * 100) / 100;
    totalAmount = Math.round((taxableAmount + taxAmount + untaxedDelivery) * 100) / 100;
  }

  return {
    applicable: true,
    paymentMode: mapping.paymentMode,
    taxMode,
    taxRate,
    taxableAmount,
    taxAmount,
    totalAmount,
  };
};

export const getActiveKpraCredentials = (settings) => {
  const kpra = settings?.kpra || {};
  const bucket = kpra.production || {};
  return {
    mode: 'production',
    ntn: String(bucket.ntn || '').trim(),
    posId: String(bucket.posId || '').trim(),
    key: decryptSecret(bucket.keyEncrypted || ''),
  };
};

export const postKpraJson = async (url, payload, timeoutMs = 10000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const text = await res.text();
    let json = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { message: text || `HTTP ${res.status}` };
    }
    return { httpStatus: res.status, data: json };
  } finally {
    clearTimeout(timer);
  }
};
