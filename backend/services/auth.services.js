

import crypto from 'crypto';

const safeEqual = (a, b) => {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
};

export const isLogin = async (Body) => {
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
  const ADMIN_EMAIL = process.env.ADMIN_EMAIL;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    return false;
  }

  const inputEmail = typeof Body?.email === 'string' ? Body.email.trim().toLowerCase() : '';
  const inputPassword = typeof Body?.password === 'string' ? Body.password : '';
  if (!inputEmail || !inputPassword) {
    return false;
  }

  const emailMatch = safeEqual(inputEmail, ADMIN_EMAIL.trim().toLowerCase());
  const passwordMatch = safeEqual(inputPassword, ADMIN_PASSWORD);
  return emailMatch && passwordMatch;
};