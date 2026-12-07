import StoreSettings from '../models/StoreSettings.model.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.util.js';

const BANNER_FOLDER = 'khyber-shinwari/banners';

// Helper: Always find the 1 settings document, or create it with defaults
export const getOrCreateSettings = async () => {
  let settings = await StoreSettings.findOne({ singletonKey: 'MAIN_STORE' });
  if (!settings) {
    settings = await StoreSettings.create({ singletonKey: 'MAIN_STORE' });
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
    banners: settings.banners,
  };
};

// 2. Admin: Get full settings
export const getAdminSettingsService = async () => {
  return await getOrCreateSettings();
};

// 3. Admin: Update general settings (Gate, Hours, Zones, Payments, Contacts)
export const updateSettingsService = async (data) => {
  const settings = await getOrCreateSettings();

  if (data.businessHours) {
    settings.businessHours = {
      ...settings.businessHours.toObject(),
      ...data.businessHours,
    };
    delete data.businessHours;
  }

  Object.assign(settings, data);
  await settings.save();
  return settings;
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