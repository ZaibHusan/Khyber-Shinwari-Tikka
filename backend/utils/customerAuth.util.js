import crypto from 'crypto';

const DEVICE_COOKIE_NAME = 'kst_device';
const DEVICE_COOKIE_MAX_AGE = 180 * 24 * 60 * 60 * 1000; // 180 days

export const hashDeviceToken = (rawToken = '') => {
  if (!rawToken) return '';
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
};

export const generateRawDeviceToken = () => crypto.randomBytes(32).toString('hex');

export const hashCustomerPin = (pin) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(pin), salt, 32).toString('hex');
  return `${salt}:${derived}`;
};

export const verifyCustomerPin = (pin, storedHash = '') => {
  if (!pin || !storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derivedBuf = crypto.scryptSync(String(pin), salt, 32);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derivedBuf.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, keyBuf);
};

export const getDeviceTokenFromReq = (req) => {
  const raw = req?.cookies?.[DEVICE_COOKIE_NAME];
  return typeof raw === 'string' && raw.length >= 16 ? raw : '';
};

export const setDeviceCookie = (res, req, rawToken) => {
  if (!res || !rawToken) return;
  const isHttps = Boolean(
    req?.secure || req?.headers?.['x-forwarded-proto'] === 'https'
  );
  res.cookie(DEVICE_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    maxAge: DEVICE_COOKIE_MAX_AGE,
  });
};

export const appendDeviceToken = (existingTokens = [], tokenHash, maxTokens = 5) => {
  if (!tokenHash) return Array.isArray(existingTokens) ? existingTokens : [];
  const filtered = (Array.isArray(existingTokens) ? existingTokens : []).filter(
    (t) => t && t !== tokenHash
  );
  return [tokenHash, ...filtered].slice(0, maxTokens);
};
