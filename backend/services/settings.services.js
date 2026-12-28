import StoreSettings from '../models/StoreSettings.model.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.util.js';
import {
  encryptSecret,
  decryptSecret,
  maskSecret,
  getActiveKpraCredentials,
} from '../utils/kpra.util.js';
import { isMailerConfigured } from '../config/mailer.js';

const BANNER_FOLDER = 'khyber-shinwari/banners';
const DEFAULT_RESTAURANT_NAME = 'Raees Khan Khyber Shinwari Tikka';

export const resolveRestaurantName = (settings) => {
  const raw = String(settings?.restaurantName || '').trim();
  if (!raw || raw === 'Khyber Shinwari Tikka') {
    return DEFAULT_RESTAURANT_NAME;
  }
  return raw;
};

const generateVisitCode = (exclude = '') => {
  for (let i = 0; i < 8; i += 1) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    if (code !== exclude) return code;
  }
  return String(Math.floor(1000 + Math.random() * 9000));
};

// Helper: Always find the 1 settings document, or create it with defaults
export const getOrCreateSettings = async () => {
  let settings = await StoreSettings.findOne({ singletonKey: 'MAIN_STORE' });
  if (!settings) {
    settings = await StoreSettings.create({ singletonKey: 'MAIN_STORE' });
  }
  let dirty = false;
  if (!settings.restaurantName || settings.restaurantName === 'Khyber Shinwari Tikka') {
    settings.restaurantName = DEFAULT_RESTAURANT_NAME;
    dirty = true;
  }
  for (const tbl of settings.tables || []) {
    if (!/^\d{4}$/.test(String(tbl.visitCode || ''))) {
      tbl.visitCode = generateVisitCode();
      tbl.visitVersion = Number(tbl.visitVersion || 1);
      dirty = true;
    }
  }
  if (dirty) {
    await settings.save();
  }
  return settings;
};

// Helper: Check if store is open right now in Peshawar (PKT)
export const isStoreCurrentlyOpen = (settings) => {
  // 1. Master Gate closed? Stop immediately
  if (!settings.isStoreOpen) return false;

  // 2. If schedule is disabled, store stays open
  if (!settings.businessHours?.enabled) return true;

  // 3. Get current Day & HH:MM in Peshawar time
  const now = new Date();
  const pktDay = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    weekday: 'short',
  }).format(now); // e.g. "Mon"

  const pktTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now); // e.g. "14:30"

  const { openDays = [], openTime = '12:00', closeTime = '23:59' } = settings.businessHours;
  if (!openDays.includes(pktDay)) return false;

  // Handle normal hours (12:00 -> 23:59) or overnight hours (12:00 -> 02:00)
  if (openTime <= closeTime) {
    return pktTime >= openTime && pktTime <= closeTime;
  }
  return pktTime >= openTime || pktTime <= closeTime;
};

// 1. Public: Get active store settings for Customer Website
export const getPublicSettingsService = async () => {
  const settings = await getOrCreateSettings();

  return {
    restaurantName: resolveRestaurantName(settings),
    isAcceptingOrders: isStoreCurrentlyOpen(settings),
    isStoreOpen: settings.isStoreOpen,
    closedMessage: settings.closedMessage,
    businessHours: settings.businessHours,
    deliveryZones: settings.deliveryZones.filter((z) => z.isActive),
    codEnabled: settings.codEnabled,
    maxCodAmount: settings.maxCodAmount,
    paymentAccounts: settings.paymentAccounts.filter((acc) => acc.isActive),
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    enableWebsiteOrder: settings.enableWebsiteOrder !== false,
    enableWhatsappOrder: settings.enableWhatsappOrder !== false,
    banners: settings.banners,
    taxConfig: (() => {
      const creds = getActiveKpraCredentials(settings);
      const hasCredentials = Boolean(creds.posId && creds.key);
      return {
        enabled:
          Boolean(settings.kpra?.enabled) &&
          Boolean(settings.kpra?.verified) &&
          hasCredentials,
        enableLocal: settings.kpra?.enableLocal !== false,
        enableOnline: settings.kpra?.enableOnline !== false,
        taxMode: settings.kpra?.taxMode || 'exclusive',
        cashTaxRate: Number(settings.kpra?.cashTaxRate ?? 15),
        cardTaxRate: Number(settings.kpra?.cardTaxRate ?? 5),
        digitalTaxRate: Number(settings.kpra?.digitalTaxRate ?? 5),
        taxDeliveryFee: Boolean(settings.kpra?.taxDeliveryFee),
        showTaxBreakdown: settings.kpra?.showTaxBreakdown !== false,
      };
    })(),
  };
};

const formatAdminSettingsResponse = (settings) => {
  const raw = settings?.toObject ? settings.toObject() : { ...settings };
  const k = raw.kpra || {};
  const sbKey = decryptSecret(k.sandbox?.keyEncrypted || '');
  const prKey = decryptSecret(k.production?.keyEncrypted || '');

  return {
    ...raw,
    restaurantName: resolveRestaurantName(raw),
    smtpConfigured: isMailerConfigured(),
    enableWebsiteOrder: raw.enableWebsiteOrder !== false,
    enableWhatsappOrder: raw.enableWhatsappOrder !== false,
    emailNotifyEnabled: Boolean(raw.emailNotifyEnabled),
    emailNotifyTo: raw.emailNotifyTo || '',
    kpra: {
      enabled: Boolean(k.enabled),
      verified: Boolean(k.verified),
      enableLocal: k.enableLocal !== false,
      enableOnline: k.enableOnline !== false,
      mode: k.mode || 'sandbox',
      taxMode: k.taxMode || 'exclusive',
      cashTaxRate: Number(k.cashTaxRate ?? 15),
      cardTaxRate: Number(k.cardTaxRate ?? 5),
      digitalTaxRate: Number(k.digitalTaxRate ?? 5),
      taxDeliveryFee: Boolean(k.taxDeliveryFee),
      showTaxBreakdown: k.showTaxBreakdown !== false,
      sandbox: {
        ntn: k.sandbox?.ntn || '',
        posId: k.sandbox?.posId || '',
        hasKey: Boolean(sbKey),
        maskedKey: maskSecret(sbKey),
      },
      production: {
        ntn: k.production?.ntn || '',
        posId: k.production?.posId || '',
        hasKey: Boolean(prKey),
        maskedKey: maskSecret(prKey),
      },
    },
  };
};

// 2. Admin: Get full settings (with masked KPRA keys)
export const getAdminSettingsService = async () => {
  const settings = await getOrCreateSettings();
  return formatAdminSettingsResponse(settings);
};

// 3. Admin: Update general settings (Gate, Hours, Zones, Payments, Contacts, KPRA)
export const updateSettingsService = async (data) => {
  const settings = await getOrCreateSettings();

  if (data.businessHours) {
    settings.businessHours = {
      ...settings.businessHours.toObject(),
      ...data.businessHours,
    };
    delete data.businessHours;
  }

  if (data.kpra) {
    const incoming = data.kpra;
    const prev = settings.kpra?.toObject ? settings.kpra.toObject() : settings.kpra || {};
    const nextPosId = String(incoming.production?.posId ?? prev.production?.posId ?? '').trim();
    const prevPosId = String(prev.production?.posId ?? '').trim();
    const newKeyProvided = Boolean(incoming.production?.key && String(incoming.production.key).trim());
    const credsChanged = nextPosId !== prevPosId || newKeyProvided;

    const nextKpra = {
      ...prev,
      enabled: incoming.enabled ?? prev.enabled ?? false,
      verified: credsChanged ? false : Boolean(prev.verified),
      enableLocal: incoming.enableLocal ?? prev.enableLocal ?? true,
      enableOnline: incoming.enableOnline ?? prev.enableOnline ?? true,
      mode: 'production',
      taxMode: incoming.taxMode || prev.taxMode || 'exclusive',
      cashTaxRate: incoming.cashTaxRate ?? prev.cashTaxRate ?? 15,
      cardTaxRate: incoming.cardTaxRate ?? prev.cardTaxRate ?? 5,
      digitalTaxRate: incoming.digitalTaxRate ?? prev.digitalTaxRate ?? 5,
      taxDeliveryFee: incoming.taxDeliveryFee ?? prev.taxDeliveryFee ?? false,
      showTaxBreakdown: incoming.showTaxBreakdown ?? prev.showTaxBreakdown ?? true,
      production: {
        ntn: incoming.production?.ntn ?? prev.production?.ntn ?? '',
        posId: nextPosId,
        keyEncrypted: newKeyProvided
          ? encryptSecret(incoming.production.key)
          : prev.production?.keyEncrypted || '',
      },
    };

    if (nextKpra.enabled) {
      if (!nextKpra.production.posId || !nextKpra.production.keyEncrypted) {
        const err = new Error(
          'Please enter both KPRA POS ID and RIMS API Key before turning Tax & KPRA ON.'
        );
        err.statusCode = 400;
        throw err;
      }
      if (!nextKpra.verified) {
        const err = new Error(
          'Please click "Test & Verify Connection" and confirm your KPRA credentials work before turning Tax & KPRA ON.'
        );
        err.statusCode = 400;
        throw err;
      }
    }

    nextKpra.auditLog = [];
    settings.kpra = nextKpra;
    delete data.kpra;
  }

  const nextEmailEnabled =
    data.emailNotifyEnabled !== undefined
      ? Boolean(data.emailNotifyEnabled)
      : Boolean(settings.emailNotifyEnabled);
  const nextEmailTo = String(
    data.emailNotifyTo !== undefined ? data.emailNotifyTo : settings.emailNotifyTo || ''
  ).trim();

  if (nextEmailEnabled && !nextEmailTo) {
    const err = new Error(
      'Please enter a Receiver Email before turning Order Email Alerts ON.'
    );
    err.statusCode = 400;
    throw err;
  }

  if (Array.isArray(data.tables)) {
    const prevById = new Map(
      (settings.tables || []).map((t) => [String(t._id), t])
    );
    const prevByName = new Map(
      (settings.tables || []).map((t) => [t.name.trim().toLowerCase(), t])
    );
    data.tables = data.tables.map((t) => {
      const existing =
        (t._id && prevById.get(String(t._id))) ||
        prevByName.get(t.name.trim().toLowerCase());
      return {
        ...t,
        visitCode:
          existing && /^\d{4}$/.test(String(existing.visitCode || ''))
            ? existing.visitCode
            : generateVisitCode(),
        visitVersion: existing ? Number(existing.visitVersion || 1) : 1,
      };
    });
  }

  Object.assign(settings, data);
  await settings.save();
  return formatAdminSettingsResponse(settings);
};

// 4. Admin: Upload a new Hero Banner to Cloudinary
export const addBannerService = async (file, title = '') => {
  if (!file) {
    const err = new Error('Please select a banner image to upload.');
    err.statusCode = 400;
    throw err;
  }

  const settings = await getOrCreateSettings();
  const uploaded = await uploadToCloudinary(file.buffer, BANNER_FOLDER);

  settings.banners.push({
    url: uploaded.url,
    publicId: uploaded.publicId,
    title,
  });

  await settings.save();
  return settings.banners;
};

// 5. Admin: Delete a Hero Banner
export const deleteBannerService = async (bannerId) => {
  const settings = await getOrCreateSettings();
  const banner = settings.banners.id(bannerId);

  if (!banner) {
    const err = new Error('Banner not found.');
    err.statusCode = 404;
    throw err;
  }

  if (banner.publicId) {
    await deleteFromCloudinary(banner.publicId).catch((e) =>
      console.error('Banner image delete failed:', e.message)
    );
  }

  banner.deleteOne();
  await settings.save();
  return settings.banners;
};