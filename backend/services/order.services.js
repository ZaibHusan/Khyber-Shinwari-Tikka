import Order from '../models/Order.model.js';
import Customer from '../models/Customer.model.js';
import Product from '../models/Product.model.js';
import Deal from '../models/Deal.model.js';
import Drink from '../models/Drink.model.js';
import TableRequest from '../models/TableRequest.model.js';
import { getOrCreateSettings, isStoreCurrentlyOpen } from './settings.services.js';
import { sendOrderAlertEmail } from './email.services.js';
import {
  handleDineInOrderClosed,
  emitTableUpdatedForTableName,
} from './table.services.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.util.js';
import { emitNewWebOrder, emitOrderUpdated, emitOrderDeleted } from '../config/socket.js';
import { calculateOrderTax } from '../utils/kpra.util.js';
import { syncOrderToKpra, sendCreditNoteForOrder } from './kpra.services.js';
import {
  hashDeviceToken,
  generateRawDeviceToken,
  hashCustomerPin,
  verifyCustomerPin,
  appendDeviceToken,
} from '../utils/customerAuth.util.js';

const PAYMENT_PROOF_FOLDER = 'khyber-shinwari/payment-proofs';

// Normalize phone number (e.g. "0300-1234567" -> "03001234567") so duplicates never happen
const normalizePhone = (phone = '') => phone.replace(/\D/g, '');

// Escape regex metacharacters so user search terms (like "+92..." or "(1kg)") never crash MongoDB
const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Generate sequential human-friendly code: KST-1001, KST-1002, ...
const generateOrderCode = async () => {
  const existing = await Order.find({}, { orderCode: 1 }).lean();
  let maxNum = 1000;
  for (const row of existing) {
    const parsed = parseInt(String(row.orderCode || '').split('-')[1], 10);
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return `KST-${maxNum + 1}`;
};

// Safely create order with automatic retry on concurrent orderCode duplicate (E11000)
const createOrderWithUniqueCode = async (payload, maxAttempts = 5) => {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const orderCode = await generateOrderCode();
    try {
      return await Order.create({ ...payload, orderCode });
    } catch (err) {
      const isDuplicateCode =
        err?.code === 11000 &&
        (err?.keyPattern?.orderCode || String(err?.message || '').includes('orderCode'));
      if (isDuplicateCode && attempt < maxAttempts - 1) {
        continue;
      }
      throw err;
    }
  }
  throw createError('Unable to generate unique order code. Please try again.', 500);
};

// Helper: Clean HTTP error builder
const createError = (message, statusCode = 400) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const getPktBoundaries = () => {
  const nowPkt = new Date(Date.now() + PKT_OFFSET_MS);
  const y = nowPkt.getUTCFullYear();
  const m = nowPkt.getUTCMonth();
  const d = nowPkt.getUTCDate();
  const startOfToday = new Date(Date.UTC(y, m, d, 0, 0, 0, 0) - PKT_OFFSET_MS);
  const startOfYesterday = new Date(startOfToday.getTime() - DAY_MS);
  const startOfLast7Days = new Date(startOfToday.getTime() - 6 * DAY_MS);
  const startOfMonth = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0) - PKT_OFFSET_MS);
  const startOfLastMonth = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0) - PKT_OFFSET_MS);
  const startOfYear = new Date(Date.UTC(y, 0, 1, 0, 0, 0, 0) - PKT_OFFSET_MS);
  return {
    startOfToday,
    startOfYesterday,
    startOfLast7Days,
    startOfMonth,
    startOfLastMonth,
    startOfYear,
  };
};

// Shared Helper: Server-side DB verification & price computation for items
export const resolveVerifiedItems = async (cartItems, { allowCustom = false } = {}) => {
  const verifiedItems = [];
  let subtotal = 0;

  for (const cartItem of cartItems) {
    if (cartItem.itemType === 'custom') {
      if (!allowCustom) {
        throw createError('Custom items are only allowed for counter orders.', 400);
      }
      const unitPrice = Math.max(0, Number(cartItem.unitPrice || 0));
      const lineTotal = unitPrice * cartItem.qty;
      subtotal += lineTotal;

      verifiedItems.push({
        itemType: 'custom',
        itemId: null,
        name: String(cartItem.name || 'Custom Item').trim(),
        variantName: cartItem.variantName?.trim() || 'Counter Item',
        spiceLevel: '',
        extras: [],
        qty: cartItem.qty,
        unitPrice,
        lineTotal,
      });
      continue;
    }

    if (cartItem.itemType === 'product') {
      const product = await Product.findById(cartItem.itemId).lean();
      if (!product || !product.isAvailable) {
        throw createError(`"${cartItem.variantName || 'Item'}" is currently unavailable.`, 400);
      }

      const variant = product.variants.find(
        (v) =>
          (cartItem.variantId && String(v._id) === cartItem.variantId) ||
          v.name.toLowerCase() === (cartItem.variantName || '').toLowerCase()
      );
      if (!variant || variant.isAvailable === false) {
        throw createError(`Selected portion of "${product.name}" is unavailable.`, 400);
      }

      const verifiedExtras = [];
      let extrasTotal = 0;
      for (const extraName of cartItem.extras || []) {
        const dbExtra = product.extras.find(
          (ex) =>
            ex.isAvailable !== false &&
            ex.name.toLowerCase() === extraName.toLowerCase()
        );
        if (dbExtra) {
          verifiedExtras.push({ name: dbExtra.name, price: dbExtra.price });
          extrasTotal += dbExtra.price;
        }
      }

      const unitPrice = variant.price + extrasTotal;
      const lineTotal = unitPrice * cartItem.qty;
      subtotal += lineTotal;

      verifiedItems.push({
        itemType: 'product',
        itemId: product._id,
        name: product.name,
        variantName: variant.name,
        spiceLevel: cartItem.spiceLevel || '',
        extras: verifiedExtras,
        qty: cartItem.qty,
        unitPrice,
        lineTotal,
      });
    } else if (cartItem.itemType === 'drink') {
      const drink = await Drink.findById(cartItem.itemId).lean();
      if (!drink || !drink.isAvailable) {
        throw createError('Selected drink is currently unavailable.', 400);
      }

      const variant = drink.variants.find(
        (v) =>
          (cartItem.variantId && String(v._id) === cartItem.variantId) ||
          v.size.toLowerCase() === (cartItem.variantName || '').toLowerCase()
      );
      if (!variant || variant.isAvailable === false) {
        throw createError(`Selected size of "${drink.name}" is unavailable.`, 400);
      }

      const unitPrice = variant.price;
      const lineTotal = unitPrice * cartItem.qty;
      subtotal += lineTotal;

      verifiedItems.push({
        itemType: 'drink',
        itemId: drink._id,
        name: drink.name,
        variantName: variant.size,
        spiceLevel: '',
        extras: [],
        qty: cartItem.qty,
        unitPrice,
        lineTotal,
      });
    } else if (cartItem.itemType === 'deal') {
      const deal = await Deal.findById(cartItem.itemId).lean();
      if (!deal || !deal.isActive) {
        throw createError('Selected deal is no longer active.', 400);
      }

      const unitPrice = deal.price;
      const lineTotal = unitPrice * cartItem.qty;
      subtotal += lineTotal;

      verifiedItems.push({
        itemType: 'deal',
        itemId: deal._id,
        name: deal.name,
        variantName: deal.badge || 'Deal Bundle',
        spiceLevel: '',
        extras: [],
        qty: cartItem.qty,
        unitPrice,
        lineTotal,
      });
    }
  }

  return { verifiedItems, subtotal };
};

// ============================================================================
// 1. PUBLIC: PLACE NEW ORDER (Server-Side Verification & Pricing)
// ============================================================================
export const placeOrderService = async (data, file, rawDeviceToken = '') => {
  const cleanPhone = normalizePhone(data.customer.phone);

  // STEP 1: Load Store Settings & Check if Store Gate / Business Hours allow orders
  const settings = await getOrCreateSettings();
  if (!isStoreCurrentlyOpen(settings)) {
    throw createError(
      settings.closedMessage || 'Sorry, the restaurant is currently closed.',
      400
    );
  }

  // STEP 2: Anti-Spam & Device/PIN Ownership Check
  let customerRecord = await Customer.findOne({ phone: cleanPhone });
  if (customerRecord?.isBlocked) {
    throw createError(
      'Unable to place order with this phone number. Please call the restaurant.',
      403
    );
  }

  const tokenHash = hashDeviceToken(rawDeviceToken);
  const existingHasTokens = Boolean(customerRecord?.deviceTokens?.length);
  const isKnownDevice = Boolean(
    tokenHash && customerRecord?.deviceTokens?.includes(tokenHash)
  );

  if (
    customerRecord &&
    !isKnownDevice &&
    (customerRecord.pinHash || existingHasTokens || customerRecord.pinResetPending)
  ) {
    if (customerRecord.pinHash) {
      throw createError(
        'This mobile number already has an account. Please enter your 4-digit PIN to unlock it before placing your order, or use another number.',
        403
      );
    }
    if (customerRecord.pinResetPending) {
      throw createError(
        'Your PIN was reset. Please set a new 4-digit PIN to unlock your account before placing your order.',
        403
      );
    }
    throw createError(
      'This mobile number already has an account on another device. Please ask the restaurant to reset your PIN, or use another mobile number.',
      403
    );
  }

  // STEP 3: Anti-Spam Check — Limit pending unverified orders per phone number
  if (data.paymentMethod === 'cod') {
    const activePendingCod = await Order.exists({
      'customer.phone': cleanPhone,
      paymentMethod: 'cod',
      status: 'pending',
    });
    if (activePendingCod) {
      throw createError(
        'You already have a pending COD order awaiting confirmation. Please wait a moment.',
        429
      );
    }
  } else {
    const activePendingOnline = await Order.countDocuments({
      'customer.phone': cleanPhone,
      paymentMethod: { $ne: 'cod' },
      status: 'pending',
    });
    if (activePendingOnline >= 2) {
      throw createError(
        'You already have pending online orders awaiting payment verification.',
        429
      );
    }
  }

  // STEP 4: Validate Delivery / Dine-In required fields
  let deliveryFee = 0;
  if (data.orderType === 'delivery') {
    if (!data.customer.area || !data.customer.address) {
      throw createError('Delivery area and street address are required for delivery.', 400);
    }

    // Look up the exact Peshawar area in StoreSettings (never trust fee from frontend!)
    const matchedZone = settings.deliveryZones.find(
      (z) =>
        z.isActive &&
        z.areaName.trim().toLowerCase() === data.customer.area.trim().toLowerCase()
    );
    if (!matchedZone) {
      throw createError('Sorry, we do not currently deliver to the selected area.', 400);
    }
    deliveryFee = matchedZone.deliveryFee;
  } else if (data.orderType === 'dine_in' && !data.tableNumber) {
    throw createError('Table number is required for Dine-In orders.', 400);
  }

  // STEP 5: Server-Side Price & Tax Calculation (NEVER trust prices from browser!)
  const { verifiedItems, subtotal } = await resolveVerifiedItems(data.items);
  const tax = calculateOrderTax({
    subtotal,
    discount: 0,
    deliveryFee,
    paymentMethod: data.paymentMethod,
    orderChannel: 'web',
    settings,
  });

  const totalAmount = tax.totalAmount;

  // STEP 6: Payment & Max COD Rules
  let paymentStatus = 'unpaid';
  // STEP 1b: Enforce Website vs WhatsApp checkout channel switches
  const requestedSource = data.orderSource === 'whatsapp' ? 'whatsapp' : 'website';
  if (requestedSource === 'whatsapp' && settings.enableWhatsappOrder === false) {
    throw createError('Ordering via WhatsApp is currently disabled. Please use Place Order.', 400);
  }
  if (requestedSource === 'website' && settings.enableWebsiteOrder === false) {
    throw createError('Direct website ordering is currently disabled. Please order via WhatsApp.', 400);
  }

  let paymentProof = { url: '', publicId: '', transactionId: data.transactionId || '' };

  if (data.paymentMethod === 'cod') {
    if (!settings.codEnabled) {
      throw createError('Cash on Delivery is currently disabled. Please pay online.', 400);
    }
    if (
      data.orderType === 'delivery' &&
      settings.maxCodAmount > 0 &&
      totalAmount > settings.maxCodAmount
    ) {
      throw createError(
        `Delivery orders above Rs. ${settings.maxCodAmount.toLocaleString()} require Easypaisa, JazzCash, or Bank payment.`,
        400
      );
    }
  } else {
    // Online Payment (Easypaisa / JazzCash / Bank):
    // Standard website orders require screenshot or TID; WhatsApp orders may send proof in WhatsApp chat
    if (data.orderSource !== 'whatsapp' && !file && !data.transactionId) {
      throw createError(
        'Please upload your payment screenshot or enter the Transaction ID.',
        400
      );
    }
    if (file) {
      const uploaded = await uploadToCloudinary(file.buffer, PAYMENT_PROOF_FOLDER);
      paymentProof.url = uploaded.url;
      paymentProof.publicId = uploaded.publicId;
    }
    paymentStatus = 'pending_verification';
  }

  // STEP 7: Save or Update Customer Profile (Device-Verified Trust + Anti-Hijack)
  const isReturningCustomer = Boolean(
    customerRecord && customerRecord.completedOrders > 0
  );
  const isNewCustomer = !isReturningCustomer;
  const deviceVerified = Boolean(isReturningCustomer && isKnownDevice);
  const addressChanged = Boolean(
    isReturningCustomer &&
      !isKnownDevice &&
      data.orderType === 'delivery' &&
      customerRecord?.lastAddress &&
      customerRecord.lastAddress.trim().toLowerCase() !==
        (data.customer.address || '').trim().toLowerCase()
  );

  const issuedRawToken = rawDeviceToken || generateRawDeviceToken();
  const issuedTokenHash = hashDeviceToken(issuedRawToken);
  const shouldUpdateSavedInfo = !customerRecord || isKnownDevice || !existingHasTokens;

  const customerSet = {};
  if (shouldUpdateSavedInfo) {
    customerSet.name = data.customer.name;
    if (data.orderType === 'delivery') {
      customerSet.lastArea = data.customer.area;
      customerSet.lastAddress = data.customer.address;
    }
  }
  if (!customerRecord || !existingHasTokens || isKnownDevice) {
    customerSet.deviceTokens = appendDeviceToken(
      customerRecord?.deviceTokens || [],
      issuedTokenHash
    );
  }

  const updatedCustomer = await Customer.findOneAndUpdate(
    { phone: cleanPhone },
    {
      ...(Object.keys(customerSet).length > 0 ? { $set: customerSet } : {}),
      $setOnInsert: {
        ...(!shouldUpdateSavedInfo
          ? {
              name: data.customer.name,
              lastArea: data.orderType === 'delivery' ? data.customer.area : '',
              lastAddress: data.orderType === 'delivery' ? data.customer.address : '',
            }
          : {}),
        completedOrders: 0,
        isBlocked: false,
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();

  // STEP 8: Create Order with unique orderCode (retry-safe under concurrent requests)
  const order = await createOrderWithUniqueCode({
    orderChannel: 'web',
    orderType: data.orderType,
    tableNumber: data.tableNumber || '',
    customer: {
      name: data.customer.name,
      phone: cleanPhone,
      area: data.customer.area || '',
      address: data.customer.address || '',
      notes: data.customer.notes || '',
    },
    isNewCustomer,
    deviceVerified,
    addressChanged,
    items: verifiedItems,
    subtotal,
    deliveryFee,
    discount: 0,
    taxableAmount: tax.taxableAmount,
    taxRate: tax.taxRate,
    taxAmount: tax.taxAmount,
    taxMode: tax.taxMode,
    totalAmount,
    kpra: {
      applicable: tax.applicable,
      mode: tax.applicable ? 'production' : '',
      paymentMode: tax.paymentMode,
      syncStatus: tax.applicable ? 'pending' : 'not_applicable',
    },
    paymentMethod: data.paymentMethod,
    paymentStatus,
    paymentProof,
    orderSource: data.orderSource || 'website',
    status: 'pending',
    statusHistory: [{ status: 'pending', at: new Date() }],
  });

  const orderObj = order.toObject ? order.toObject() : order;
  orderObj.customerCompletedOrders = Number(customerRecord?.completedOrders || 0);
  emitNewWebOrder(orderObj);
  sendOrderAlertEmail(orderObj, settings)
    .then((res) => {
      if (res?.skipped) {
        console.log(`Order Email Skipped (#${orderObj.orderCode}):`, res.reason);
      } else {
        console.log(`Order Email Sent (#${orderObj.orderCode}) ->`, res?.accepted?.[0] || settings?.emailNotifyTo);
      }
    })
    .catch((err) => console.error('Order Email Error:', err.message));
  return {
    order: orderObj,
    hasPin: Boolean(updatedCustomer?.pinHash),
    issuedDeviceToken: rawDeviceToken ? '' : issuedRawToken,
  };
};

// ============================================================================
// 2. PUBLIC: LIVE TRACK ORDER BY CODE (e.g. KST-1001)
// ============================================================================
export const trackOrderService = async (orderCode) => {
  // Use .select() so we only expose safe tracking details (not internal flags/publicId)
  return await Order.findOne({ orderCode: orderCode.trim().toUpperCase() })
    .select(
      'orderCode orderType tableNumber customer.name customer.area items subtotal deliveryFee discount taxAmount taxRate taxMode refundStatus totalAmount paymentMethod paymentStatus status statusHistory cancelReason createdAt'
    )
    .lean();
};

// ============================================================================
// 3. PUBLIC: DEVICE-LOCKED PROFILE & PIN AUTHENTICATION (No Password Needed)
// ============================================================================
export const getCustomerProfileService = async (phone, rawDeviceToken = '') => {
  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone || !/^03\d{9}$/.test(cleanPhone)) {
    throw createError('Enter a valid Pakistani mobile number (e.g., 03001234567).', 400);
  }

  const customer = await Customer.findOne({ phone: cleanPhone })
    .select(
      'name phone lastArea lastAddress completedOrders pinHash pinResetPending deviceTokens isBlocked'
    )
    .lean();

  if (!customer) {
    return {
      exists: false,
      isBlocked: false,
      deviceVerified: false,
      hasPin: false,
      pinResetPending: false,
      customer: null,
      stats: null,
      recentOrders: [],
    };
  }

  const tokenHash = hashDeviceToken(rawDeviceToken);
  const isKnownDevice = Boolean(
    tokenHash && customer.deviceTokens?.includes(tokenHash)
  );
  const hasPin = Boolean(customer.pinHash);
  const pinResetPending = Boolean(customer.pinResetPending && !hasPin);
  const isBlocked = Boolean(customer.isBlocked);

  if (!isKnownDevice) {
    return {
      exists: true,
      isBlocked,
      deviceVerified: false,
      hasPin,
      pinResetPending,
      customer: null,
      stats: null,
      recentOrders: [],
    };
  }

  const [recentOrders, orderStats] = await Promise.all([
    Order.find({ 'customer.phone': cleanPhone })
      .select(
        'orderCode orderType tableNumber subtotal deliveryFee discount taxAmount taxRate taxMode refundStatus totalAmount paymentMethod paymentStatus status cancelReason createdAt items'
      )
      .sort({ createdAt: -1 })
      .limit(25)
      .lean(),
    Order.aggregate([
      { $match: { 'customer.phone': cleanPhone } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] },
          },
          activeOrders: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$status',
                    ['pending', 'confirmed', 'preparing', 'out_for_delivery'],
                  ],
                },
                1,
                0,
              ],
            },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
          totalSpent: {
            $sum: {
              $cond: [{ $ne: ['$status', 'cancelled'] }, '$totalAmount', 0],
            },
          },
        },
      },
    ]),
  ]);

  const stats = orderStats[0] || {
    totalOrders: 0,
    completedOrders: customer.completedOrders || 0,
    activeOrders: 0,
    cancelledOrders: 0,
    totalSpent: 0,
  };

  return {
    exists: true,
    isBlocked,
    deviceVerified: true,
    hasPin,
    customer: {
      _id: customer._id,
      name: customer.name,
      phone: customer.phone,
      lastArea: customer.lastArea,
      lastAddress: customer.lastAddress,
      completedOrders: customer.completedOrders,
    },
    stats,
    recentOrders,
  };
};

export const setCustomerPinService = async (
  phone,
  { pin, currentPin, orderCode },
  rawDeviceToken = ''
) => {
  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone || !/^03\d{9}$/.test(cleanPhone)) {
    throw createError('Enter a valid Pakistani mobile number.', 400);
  }

  const customer = await Customer.findOne({ phone: cleanPhone });
  if (!customer) {
    throw createError('No account found for this phone number yet. Place an order first.', 404);
  }

  const tokenHash = hashDeviceToken(rawDeviceToken);
  const isKnownDevice = Boolean(
    tokenHash && customer.deviceTokens?.includes(tokenHash)
  );

  if (customer.pinHash) {
    if (!isKnownDevice) {
      throw createError('Please unlock your device with your current PIN first.', 403);
    }
    if (!currentPin || !verifyCustomerPin(currentPin, customer.pinHash)) {
      throw createError('Current 4-digit PIN is incorrect.', 401);
    }
  } else if (!isKnownDevice && !customer.pinResetPending) {
    const cleanCode = String(orderCode || '').trim().toUpperCase();
    const matchingOrder = cleanCode
      ? await Order.exists({ orderCode: cleanCode, 'customer.phone': cleanPhone })
      : null;
    if (!matchingOrder) {
      throw createError(
        'Please set your PIN from the phone you used to order, or enter your Order Code.',
        403
      );
    }
  }

  const issuedRawToken = rawDeviceToken || generateRawDeviceToken();
  const issuedTokenHash = hashDeviceToken(issuedRawToken);
  customer.pinHash = hashCustomerPin(pin);
  customer.pinResetPending = false;
  customer.deviceTokens = appendDeviceToken(customer.deviceTokens, issuedTokenHash);
  await customer.save();

  return {
    hasPin: true,
    deviceVerified: true,
    issuedDeviceToken: rawDeviceToken ? '' : issuedRawToken,
  };
};

export const unlockCustomerWithPinService = async (phone, pin, rawDeviceToken = '') => {
  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone || !/^03\d{9}$/.test(cleanPhone)) {
    throw createError('Enter a valid Pakistani mobile number.', 400);
  }

  const customer = await Customer.findOne({ phone: cleanPhone });
  if (!customer) {
    throw createError('No account found for this phone number.', 404);
  }
  if (!customer.pinHash) {
    throw createError('No 4-digit PIN has been set for this number yet.', 400);
  }
  if (!verifyCustomerPin(pin, customer.pinHash)) {
    throw createError('Incorrect 4-digit PIN. Please try again.', 401);
  }

  const issuedRawToken = rawDeviceToken || generateRawDeviceToken();
  const issuedTokenHash = hashDeviceToken(issuedRawToken);
  customer.deviceTokens = appendDeviceToken(customer.deviceTokens, issuedTokenHash);
  await customer.save();

  const profile = await getCustomerProfileService(cleanPhone, issuedRawToken);
  return {
    ...profile,
    issuedDeviceToken: rawDeviceToken ? '' : issuedRawToken,
  };
};

// ============================================================================
// 3B. PUBLIC: UPDATE CUSTOMER NAME / SAVED ADDRESS BY PHONE (Device-Verified)
// ============================================================================
export const updateCustomerProfileService = async (phone, data, rawDeviceToken = '') => {
  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone || !/^03\d{9}$/.test(cleanPhone)) {
    throw createError('Enter a valid Pakistani mobile number (e.g., 03001234567).', 400);
  }

  const existing = await Customer.findOne({ phone: cleanPhone }).lean();
  if (!existing) {
    throw createError('Customer profile not found.', 404);
  }
  if (existing.isBlocked) {
    throw createError('This phone number is restricted. Please contact the restaurant.', 403);
  }

  const tokenHash = hashDeviceToken(rawDeviceToken);
  const isKnownDevice = Boolean(
    tokenHash && existing.deviceTokens?.includes(tokenHash)
  );
  if (!isKnownDevice) {
    throw createError('Please unlock this device with your 4-digit PIN before editing.', 403);
  }

  const updateSet = {};
  if (data.name !== undefined && data.name.trim()) {
    updateSet.name = data.name.trim();
  }
  if (data.lastArea !== undefined) {
    updateSet.lastArea = data.lastArea.trim();
  }
  if (data.lastAddress !== undefined) {
    updateSet.lastAddress = data.lastAddress.trim();
  }

  const updated = await Customer.findOneAndUpdate(
    { phone: cleanPhone },
    {
      $set: updateSet,
      $setOnInsert: { completedOrders: 0, isBlocked: false },
    },
    { upsert: true, returnDocument: 'after' }
  )
    .select('name phone lastArea lastAddress completedOrders')
    .lean();

  return updated;
};

// ============================================================================
// 4. ADMIN: LIST ORDERS WITH FILTERS & COUNTS
// ============================================================================
export const getAdminOrdersService = async (filters = {}) => {
  const query = {};
  const excludeOpenLocal =
    filters.excludeOpenLocal === 'true' || filters.excludeOpenLocal === '1';

  if (filters.status && filters.status !== 'all') {
    query.status = filters.status;
  }
  if (filters.orderType && filters.orderType !== 'all') {
    query.orderType = filters.orderType;
  }
  if (excludeOpenLocal) {
    query.$nor = [
      { orderChannel: 'local', status: { $nin: ['delivered', 'cancelled'] } },
    ];
  }
  if (filters.search) {
    const regex = { $regex: escapeRegex(filters.search.trim()), $options: 'i' };
    query.$or = [
      { orderCode: regex },
      { 'customer.name': regex },
      { 'customer.phone': regex },
    ];
  }

  const countPipeline = [];
  if (excludeOpenLocal) {
    countPipeline.push({
      $match: {
        $nor: [
          { orderChannel: 'local', status: { $nin: ['delivered', 'cancelled'] } },
        ],
      },
    });
  }
  countPipeline.push({ $group: { _id: '$status', count: { $sum: 1 } } });

  const [orders, counts] = await Promise.all([
    Order.find(query).sort({ createdAt: -1 }).limit(200).lean(),
    Order.aggregate(countPipeline),
  ]);

  const statusCounts = counts.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  // Attach isCustomerBlocked & customerCompletedOrders so Admin sees exact trust level in 1 glance
  const phones = [...new Set(orders.map((o) => o.customer?.phone).filter(Boolean))];
  const custDocs = phones.length
    ? await Customer.find({ phone: { $in: phones } })
        .select('phone isBlocked completedOrders')
        .lean()
    : [];
  const custMap = new Map(custDocs.map((c) => [c.phone, c]));

  const enrichedOrders = orders.map((order) => {
    const cust = custMap.get(order.customer?.phone);
    return {
      ...order,
      isCustomerBlocked: Boolean(cust?.isBlocked),
      customerCompletedOrders: Number(cust?.completedOrders || 0),
    };
  });

  return { orders: enrichedOrders, statusCounts };
};

// ============================================================================
// 5. ADMIN: UPDATE ORDER STATUS (+ Mark Customer Trusted on Delivery)
// ============================================================================
// Recalculate & store tax snapshot on an order (used when payment method changes at settle time)
const applyTaxSnapshot = (order, settings) => {
  const tax = calculateOrderTax({
    subtotal: order.subtotal,
    discount: order.discount || 0,
    deliveryFee: order.deliveryFee || 0,
    paymentMethod: order.paymentMethod,
    orderChannel: order.orderChannel || 'web',
    settings,
  });
  order.taxableAmount = tax.taxableAmount;
  order.taxRate = tax.taxRate;
  order.taxAmount = tax.taxAmount;
  order.taxMode = tax.taxMode;
  order.totalAmount = tax.totalAmount;
  if (!order.kpra) order.kpra = {};
  order.kpra.applicable = tax.applicable;
  order.kpra.mode = tax.applicable ? 'production' : '';
  order.kpra.paymentMode = tax.paymentMode;
  if (tax.applicable && (!order.kpra.syncStatus || order.kpra.syncStatus === 'not_applicable')) {
    order.kpra.syncStatus = 'pending';
  } else if (!tax.applicable && order.kpra.syncStatus !== 'synced') {
    order.kpra.syncStatus = 'not_applicable';
  }
};

export const updateOrderStatusService = async (
  orderId,
  { status, cancelReason, markPaid = false, paymentMethod, transactionId }
) => {
  const order = await Order.findById(orderId);
  if (!order) throw createError('Order not found', 404);

  if (order.status === 'delivered' || order.status === 'cancelled') {
    throw createError(`Order is already ${order.status} and cannot be changed.`, 400);
  }

  if (
    order.kpra?.syncStatus !== 'synced' &&
    ((paymentMethod && paymentMethod !== order.paymentMethod) || markPaid)
  ) {
    if (paymentMethod) order.paymentMethod = paymentMethod;
    const settings = await getOrCreateSettings();
    applyTaxSnapshot(order, settings);
  }
  if (transactionId !== undefined && transactionId.trim()) {
    order.paymentProof = {
      ...(order.paymentProof?.toObject ? order.paymentProof.toObject() : order.paymentProof || {}),
      transactionId: transactionId.trim(),
    };
  }

  if (markPaid) {
    order.paymentStatus = 'paid';
  }

  // Enforce online payment verification on Web orders unless explicitly marked paid
  if (
    status !== 'cancelled' &&
    order.paymentMethod !== 'cod' &&
    order.paymentStatus !== 'paid' &&
    order.orderChannel !== 'local'
  ) {
    throw createError(
      'Please verify & mark the online payment as Paid before confirming this order.',
      400
    );
  }

  order.status = status;
  order.statusHistory.push({ status, at: new Date() });

  if (status === 'cancelled') {
    if (cancelReason) order.cancelReason = cancelReason;
    if (order.paymentStatus === 'paid') {
      order.refundStatus = 'refund_pending';
      order.refundAmount = order.totalAmount;
      order.refundNote = cancelReason || 'Order cancelled after payment';
    }
  }

  // When delivered: settle payment & upgrade Customer completedOrders if phone present
  if (status === 'delivered') {
    if (order.paymentMethod === 'cod' || markPaid || order.orderChannel === 'local') {
      order.paymentStatus = 'paid';
    }
    if (order.customer?.phone) {
      await Customer.findOneAndUpdate(
        { phone: order.customer.phone },
        { $inc: { completedOrders: 1 } }
      );
    }
  }

  await order.save();
  emitOrderUpdated(order.toObject ? order.toObject() : order);

  if (order.orderType === 'dine_in' && order.tableNumber) {
    if (status === 'delivered' || status === 'cancelled') {
      handleDineInOrderClosed(order.tableNumber).catch(() => {});
    } else {
      emitTableUpdatedForTableName(order.tableNumber, {
        orderId: String(order._id),
        status,
      }).catch(() => {});
    }
  }

  // Trigger KPRA Invoice or Credit Note asynchronously (never block counter/checkout)
  if (status === 'cancelled' && order.kpra?.syncStatus === 'synced') {
    sendCreditNoteForOrder(order._id, cancelReason || 'Order cancelled').catch(() => {});
  } else if (
    order.kpra?.applicable &&
    order.kpra?.syncStatus === 'pending' &&
    order.paymentStatus === 'paid' &&
    ['confirmed', 'preparing', 'out_for_delivery', 'delivered'].includes(status)
  ) {
    syncOrderToKpra(order._id).catch(() => {});
  }

  return order;
};

export const markOrderRefundedService = async (orderId, refundNote = '') => {
  const order = await Order.findById(orderId);
  if (!order) throw createError('Order not found', 404);
  if (order.status !== 'cancelled') {
    throw createError('Only cancelled orders can be marked as refunded.', 400);
  }
  order.refundStatus = 'refunded';
  order.refundedAt = new Date();
  if (refundNote && refundNote.trim()) {
    order.refundNote = refundNote.trim();
  }
  await order.save();
  emitOrderUpdated(order.toObject ? order.toObject() : order);
  return order;
};

// ============================================================================
// 5B. ADMIN: DELETE ORDER (Removes from Earnings & Recalculates Customer Trust)
// ============================================================================
export const deleteOrderService = async (orderId) => {
  const existing = await Order.findById(orderId).lean();
  if (!existing) throw createError('Order not found', 404);
  if (existing.status !== 'delivered' && existing.status !== 'cancelled') {
    throw createError('Only Delivered or Cancelled orders can be deleted. Please cancel active orders first.', 400);
  }
  if (existing.kpra?.syncStatus === 'synced' && existing.kpra?.creditNoteStatus !== 'synced') {
    throw createError(
      'This invoice is synced with KPRA. Cancel it and ensure the KPRA Credit Note is synced before deleting.',
      400
    );
  }

  const order = await Order.findByIdAndDelete(orderId).lean();
  if (!order) throw createError('Order not found', 404);

  if (order.paymentProof?.publicId) {
    await deleteFromCloudinary(order.paymentProof.publicId);
  }

  if (order.status === 'delivered' && order.customer?.phone) {
    const remainingDelivered = await Order.countDocuments({
      'customer.phone': order.customer.phone,
      status: 'delivered',
    });
    await Customer.findOneAndUpdate(
      { phone: order.customer.phone },
      { $set: { completedOrders: remainingDelivered } }
    );
  }

  emitOrderDeleted(order._id);
  return order;
};

// ============================================================================
// 6. ADMIN: VERIFY, SETTLE CASH/ONLINE OR REJECT PAYMENT
// ============================================================================
export const verifyOrderPaymentService = async (orderId, data) => {
  const order = await Order.findById(orderId);
  if (!order) throw createError('Order not found', 404);

  const payload = typeof data === 'string' ? { paymentStatus: data } : data || {};
  order.paymentStatus = payload.paymentStatus;
  if (
    payload.paymentMethod &&
    payload.paymentMethod !== order.paymentMethod &&
    order.kpra?.syncStatus !== 'synced'
  ) {
    order.paymentMethod = payload.paymentMethod;
    const settings = await getOrCreateSettings();
    applyTaxSnapshot(order, settings);
  } else if (payload.paymentMethod) {
    order.paymentMethod = payload.paymentMethod;
  }
  if (payload.transactionId !== undefined && String(payload.transactionId).trim()) {
    order.paymentProof = {
      ...(order.paymentProof?.toObject
        ? order.paymentProof.toObject()
        : order.paymentProof || {}),
      transactionId: String(payload.transactionId).trim(),
    };
  }
  await order.save();
  emitOrderUpdated(order.toObject ? order.toObject() : order);
  if (
    order.paymentStatus === 'paid' &&
    ['confirmed', 'preparing', 'out_for_delivery', 'delivered'].includes(order.status) &&
    order.kpra?.applicable &&
    order.kpra?.syncStatus === 'pending'
  ) {
    syncOrderToKpra(order._id).catch(() => {});
  }
  return order;
};

// ============================================================================
// 7. ADMIN: BLOCK / UNBLOCK SPAM PHONE NUMBER
// ============================================================================
export const toggleBlockCustomerService = async (phone, isBlocked) => {
  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone || cleanPhone.length < 10) {
    throw createError('Invalid phone number.', 400);
  }
  const customer = await Customer.findOneAndUpdate(
    { phone: cleanPhone },
    { $set: { isBlocked } },
    { upsert: true, returnDocument: 'after' }
  );
  return customer;
};

export const resetCustomerPinService = async (phone) => {
  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone || cleanPhone.length < 10) {
    throw createError('Invalid phone number.', 400);
  }
  const customer = await Customer.findOneAndUpdate(
    { phone: cleanPhone },
    { $set: { pinHash: '', pinResetPending: true, deviceTokens: [] } },
    { returnDocument: 'after' }
  );
  if (!customer) {
    throw createError('Customer not found.', 404);
  }
  return customer;
};

export const deleteCustomerService = async (phone) => {
  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone || cleanPhone.length < 10) {
    throw createError('Invalid phone number.', 400);
  }

  const [customer, customerOrders] = await Promise.all([
    Customer.findOne({ phone: cleanPhone }).lean(),
    Order.find({ 'customer.phone': cleanPhone }).lean(),
  ]);

  if (!customer && customerOrders.length === 0) {
    throw createError('Customer not found.', 404);
  }

  const hasActiveOrder = customerOrders.some((o) =>
    ['pending', 'confirmed', 'preparing', 'out_for_delivery'].includes(o.status)
  );
  if (hasActiveOrder) {
    throw createError(
      'This customer has active orders in progress. Please complete or cancel them before deleting the customer.',
      400
    );
  }

  const hasUnsyncedKpraInvoice = customerOrders.some(
    (o) => o.kpra?.syncStatus === 'synced' && o.kpra?.creditNoteStatus !== 'synced'
  );
  if (hasUnsyncedKpraInvoice) {
    throw createError(
      'This customer has a KPRA-synced invoice. Cancel that order first so its KPRA Credit Note is issued before deleting.',
      400
    );
  }

  for (const ord of customerOrders) {
    if (ord.paymentProof?.publicId) {
      await deleteFromCloudinary(ord.paymentProof.publicId);
    }
  }

  const deletedOrderIds = customerOrders.map((o) => String(o._id));
  if (customerOrders.length > 0) {
    await Order.deleteMany({ 'customer.phone': cleanPhone });
    for (const id of deletedOrderIds) {
      emitOrderDeleted(id);
    }
  }

  await Customer.findOneAndDelete({ phone: cleanPhone });

  return {
    phone: cleanPhone,
    name: customer?.name || 'Customer',
    deletedOrdersCount: deletedOrderIds.length,
    deletedOrderIds,
  };
};

// ============================================================================
// 8. ADMIN: LIST ALL CUSTOMERS WITH ORDER & SPEND TOTALS
// ============================================================================
export const getAdminCustomersService = async (filters = {}) => {
  const query = {};
  if (filters.search) {
    const regex = { $regex: escapeRegex(filters.search.trim()), $options: 'i' };
    query.$or = [{ name: regex }, { phone: regex }, { lastArea: regex }];
  }
  if (filters.filter === 'blocked') {
    query.isBlocked = true;
  } else if (filters.filter === 'repeat') {
    query.completedOrders = { $gte: 2 };
  }

  const [customers, orderAgg, totalAll, repeatAll, blockedAll] = await Promise.all([
    Customer.find(query).sort({ updatedAt: -1 }).limit(300).lean(),
    Order.aggregate([
      {
        $group: {
          _id: '$customer.phone',
          totalOrders: { $sum: 1 },
          activeOrders: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$status',
                    ['pending', 'confirmed', 'preparing', 'out_for_delivery'],
                  ],
                },
                1,
                0,
              ],
            },
          },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
          totalSpent: {
            $sum: {
              $cond: [{ $ne: ['$status', 'cancelled'] }, '$totalAmount', 0],
            },
          },
          lastOrderAt: { $max: '$createdAt' },
        },
      },
    ]),
    Customer.countDocuments({}),
    Customer.countDocuments({ completedOrders: { $gte: 2 } }),
    Customer.countDocuments({ isBlocked: true }),
  ]);

  const statsMap = new Map(orderAgg.map((row) => [row._id, row]));

  const list = customers.map((cust) => {
    const s = statsMap.get(cust.phone) || {};
    return {
      _id: cust._id,
      name: cust.name || 'Guest',
      phone: cust.phone,
      lastArea: cust.lastArea || '',
      lastAddress: cust.lastAddress || '',
      isBlocked: Boolean(cust.isBlocked),
      hasPin: Boolean(cust.pinHash),
      totalOrders: s.totalOrders || 0,
      activeOrders: s.activeOrders || 0,
      completedOrders: s.deliveredOrders ?? cust.completedOrders ?? 0,
      cancelledOrders: s.cancelledOrders || 0,
      totalSpent: s.totalSpent || 0,
      lastOrderAt: s.lastOrderAt || cust.updatedAt,
    };
  });

  list.sort(
    (a, b) => new Date(b.lastOrderAt || 0) - new Date(a.lastOrderAt || 0)
  );

  return {
    customers: list,
    summary: {
      totalCustomers: totalAll,
      repeatCustomers: repeatAll,
      blockedCustomers: blockedAll,
    },
  };
};

// ============================================================================
// 9. ADMIN: CREATE LOCAL HOTEL COUNTER / TABLE ORDER (POS)
// ============================================================================
export const createLocalOrderService = async (data) => {
  const tableNumber = (data.tableNumber || '').trim();
  if (data.orderType === 'dine_in' && !tableNumber) {
    throw createError('Please select or enter a table name for Dine-In.', 400);
  }

  // Prevent duplicate open orders on a busy table
  if (data.orderType === 'dine_in') {
    const escapedTable = tableNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const busyOrder = await Order.findOne({
      orderChannel: 'local',
      orderType: 'dine_in',
      status: { $nin: ['delivered', 'cancelled'] },
      tableNumber: { $regex: new RegExp(`^${escapedTable}$`, 'i') },
    })
      .select('orderCode')
      .lean();
    if (busyOrder) {
      throw createError(
        `${tableNumber} is already busy (#${busyOrder.orderCode}). Add items to it or collect payment first.`,
        409
      );
    }
  }

  const settings = await getOrCreateSettings();
  const { verifiedItems, subtotal } = await resolveVerifiedItems(data.items, { allowCustom: true });
  const discount = Math.min(Number(data.discount || 0), subtotal);
  const tax = calculateOrderTax({
    subtotal,
    discount,
    deliveryFee: 0,
    paymentMethod: data.paymentMethod || 'cod',
    orderChannel: 'local',
    settings,
  });
  const totalAmount = tax.totalAmount;

  const rawPhone = data.customer?.phone || '';
  const cleanPhone = rawPhone ? normalizePhone(rawPhone) : '';
  const custName =
    data.customer?.name?.trim() ||
    (data.orderType === 'dine_in' ? tableNumber : 'Walk-In Guest');

  let isNewCustomer = true;
  if (cleanPhone && /^03\d{9}$/.test(cleanPhone)) {
    const existing = await Customer.findOne({ phone: cleanPhone }).lean();
    isNewCustomer = !existing || existing.completedOrders === 0;
    await Customer.findOneAndUpdate(
      { phone: cleanPhone },
      {
        $set: { name: custName },
        ...(data.status === 'delivered' ? { $inc: { completedOrders: 1 } } : {}),
        $setOnInsert: { isBlocked: false, ...(data.status === 'delivered' ? {} : { completedOrders: 0 }) },
      },
      { upsert: true }
    );
  }

  const initialStatus = data.status || 'preparing';
  const finalPaymentStatus =
    initialStatus === 'delivered' ? 'paid' : data.paymentStatus || 'unpaid';

  const order = await createOrderWithUniqueCode({
    orderChannel: 'local',
    orderType: data.orderType || 'dine_in',
    tableNumber: data.orderType === 'dine_in' ? tableNumber : '',
    customer: {
      name: custName,
      phone: cleanPhone,
      area: '',
      address: '',
      notes: data.customer?.notes?.trim() || '',
    },
    isNewCustomer,
    deviceVerified: true,
    addressChanged: false,
    items: verifiedItems,
    subtotal,
    deliveryFee: 0,
    discount,
    taxableAmount: tax.taxableAmount,
    taxRate: tax.taxRate,
    taxAmount: tax.taxAmount,
    taxMode: tax.taxMode,
    totalAmount,
    kpra: {
      applicable: tax.applicable,
      mode: tax.applicable ? 'production' : '',
      paymentMode: tax.paymentMode,
      syncStatus: tax.applicable ? 'pending' : 'not_applicable',
    },
    paymentMethod: data.paymentMethod || 'cod',
    paymentStatus: finalPaymentStatus,
    billQrType: data.billQrType !== undefined ? data.billQrType : 'easypaisa',
    billQrAccountId: data.billQrAccountId || '',
    paymentProof: {
      url: '',
      publicId: '',
      transactionId: data.transactionId?.trim() || '',
    },
    status: initialStatus,
    statusHistory: [{ status: initialStatus, at: new Date() }],
  });

  emitOrderUpdated(order.toObject ? order.toObject() : order);
  if (order.orderType === 'dine_in' && order.tableNumber) {
    emitTableUpdatedForTableName(order.tableNumber, {
      orderId: String(order._id),
      status: initialStatus,
    }).catch(() => {});
  }
  if (
    initialStatus === 'delivered' &&
    finalPaymentStatus === 'paid' &&
    order.kpra?.applicable &&
    order.kpra?.syncStatus === 'pending'
  ) {
    syncOrderToKpra(order._id).catch(() => {});
  }
  return order;
};

// ============================================================================
// 10. ADMIN: APPEND EXTRA ITEMS TO AN OPEN ORDER (E.g. Table Re-order)
// ============================================================================
export const appendOrderItemsService = async (orderId, { items, notes }) => {
  const order = await Order.findById(orderId);
  if (!order) throw createError('Order not found', 404);
  if (order.status === 'delivered' || order.status === 'cancelled') {
    throw createError(`Cannot add items to a ${order.status} order.`, 400);
  }

  const { verifiedItems } = await resolveVerifiedItems(items, { allowCustom: true });

  const itemSignature = (item) => {
    const ext = (item.extras || [])
      .map((ex) => ex.name)
      .sort()
      .join('|');
    return `${item.itemType}::${item.itemId || item.name}::${item.unitPrice}::${item.variantName || ''}::${item.spiceLevel || ''}::${ext}`;
  };

  for (const newItem of verifiedItems) {
    const sig = itemSignature(newItem);
    const existing = order.items.find((row) => itemSignature(row) === sig);
    if (existing) {
      existing.qty += newItem.qty;
      existing.lineTotal = existing.unitPrice * existing.qty;
    } else {
      order.items.push(newItem);
    }
  }

  const settings = await getOrCreateSettings();
  const nextSubtotal = order.items.reduce((sum, row) => sum + Number(row.lineTotal || 0), 0);
  const tax = calculateOrderTax({
    subtotal: nextSubtotal,
    discount: order.discount || 0,
    deliveryFee: order.deliveryFee || 0,
    paymentMethod: order.paymentMethod || 'cod',
    orderChannel: order.orderChannel || 'local',
    settings,
  });
  order.subtotal = nextSubtotal;
  order.taxableAmount = tax.taxableAmount;
  order.taxRate = tax.taxRate;
  order.taxAmount = tax.taxAmount;
  order.taxMode = tax.taxMode;
  order.totalAmount = tax.totalAmount;
  if (order.kpra) {
    order.kpra.applicable = tax.applicable;
    order.kpra.paymentMode = tax.paymentMode;
    order.kpra.syncStatus = tax.applicable ? 'pending' : 'not_applicable';
  }

  if (notes && notes.trim()) {
    const combined = [order.customer?.notes, notes.trim()].filter(Boolean).join(' · ');
    order.customer.notes = combined.slice(0, 300);
  }

  await order.save();
  emitOrderUpdated(order.toObject ? order.toObject() : order);
  if (order.orderType === 'dine_in' && order.tableNumber) {
    emitTableUpdatedForTableName(order.tableNumber, {
      orderId: String(order._id),
      itemsAppended: true,
    }).catch(() => {});
  }
  return { order, addedItems: verifiedItems };
};

// ============================================================================
// 11. ADMIN: LIVE CONNECTED DASHBOARD STATS (LOCAL + WEB HISAB)
// ============================================================================
const buildPeriodGroupPipeline = (matchStage) => [
  ...(matchStage ? [{ $match: matchStage }] : []),
  {
    $project: {
      totalAmount: 1,
      paymentMethod: 1,
      orderType: 1,
      isLocal: {
        $or: [
          { $eq: ['$orderChannel', 'local'] },
          { $eq: ['$orderType', 'dine_in'] },
        ],
      },
    },
  },
  {
    $group: {
      _id: null,
      totalSales: { $sum: '$totalAmount' },
      orderCount: { $sum: 1 },
      localSales: { $sum: { $cond: ['$isLocal', '$totalAmount', 0] } },
      localOrders: { $sum: { $cond: ['$isLocal', 1, 0] } },
      webSales: { $sum: { $cond: ['$isLocal', 0, '$totalAmount'] } },
      webOrders: { $sum: { $cond: ['$isLocal', 0, 1] } },
      cashSales: {
        $sum: { $cond: [{ $eq: ['$paymentMethod', 'cod'] }, '$totalAmount', 0] },
      },
      cardSales: {
        $sum: { $cond: [{ $eq: ['$paymentMethod', 'card'] }, '$totalAmount', 0] },
      },
      easypaisaSales: {
        $sum: { $cond: [{ $eq: ['$paymentMethod', 'easypaisa'] }, '$totalAmount', 0] },
      },
      jazzcashSales: {
        $sum: { $cond: [{ $eq: ['$paymentMethod', 'jazzcash'] }, '$totalAmount', 0] },
      },
      bankSales: {
        $sum: { $cond: [{ $eq: ['$paymentMethod', 'bank'] }, '$totalAmount', 0] },
      },
      onlineSales: {
        $sum: { $cond: [{ $ne: ['$paymentMethod', 'cod'] }, '$totalAmount', 0] },
      },
      dineInOrders: {
        $sum: { $cond: [{ $eq: ['$orderType', 'dine_in'] }, 1, 0] },
      },
      takeawayOrders: {
        $sum: { $cond: [{ $eq: ['$orderType', 'takeaway'] }, 1, 0] },
      },
      deliveryOrders: {
        $sum: { $cond: [{ $eq: ['$orderType', 'delivery'] }, 1, 0] },
      },
    },
  },
];

const EMPTY_BUCKET = {
  totalSales: 0,
  orderCount: 0,
  avgOrderValue: 0,
  localSales: 0,
  localOrders: 0,
  webSales: 0,
  webOrders: 0,
  cashSales: 0,
  cardSales: 0,
  easypaisaSales: 0,
  jazzcashSales: 0,
  bankSales: 0,
  onlineSales: 0,
  dineInOrders: 0,
  takeawayOrders: 0,
  deliveryOrders: 0,
};

const formatBucket = (arr) => {
  const row = arr && arr[0] ? { ...EMPTY_BUCKET, ...arr[0] } : { ...EMPTY_BUCKET };
  row.avgOrderValue =
    row.orderCount > 0 ? Math.round(row.totalSales / row.orderCount) : 0;
  return row;
};

const VALID_PERIODS = [
  'today',
  'yesterday',
  'last7Days',
  'month',
  'lastMonth',
  'year',
  'allTime',
];

export const getAdminDashboardStatsService = async (requestedPeriod = 'today') => {
  const period = VALID_PERIODS.includes(requestedPeriod) ? requestedPeriod : 'today';
  const {
    startOfToday,
    startOfYesterday,
    startOfLast7Days,
    startOfMonth,
    startOfLastMonth,
    startOfYear,
  } = getPktBoundaries();
  const isLocalCond = {
    $or: [{ $eq: ['$orderChannel', 'local'] }, { $eq: ['$orderType', 'dine_in'] }],
  };

  const periodMatchMap = {
    today: { createdAt: { $gte: startOfToday } },
    yesterday: { createdAt: { $gte: startOfYesterday, $lt: startOfToday } },
    last7Days: { createdAt: { $gte: startOfLast7Days } },
    month: { createdAt: { $gte: startOfMonth } },
    lastMonth: { createdAt: { $gte: startOfLastMonth, $lt: startOfMonth } },
    year: { createdAt: { $gte: startOfYear } },
    allTime: null,
  };
  const selectedMatch = periodMatchMap[period];

  const [
    salesFacet,
    liveAgg,
    openLocalOrders,
    recentLocalOrders,
    recentOrders,
    pendingTableRequests,
  ] = await Promise.all([
    Order.aggregate([
      // Only count actually PAID, non-cancelled orders in revenue & payment totals
      { $match: { status: { $ne: 'cancelled' }, paymentStatus: 'paid' } },
      {
        $facet: {
          selected: buildPeriodGroupPipeline(selectedMatch),
          topDishes: [
            ...(selectedMatch ? [{ $match: selectedMatch }] : []),
            { $unwind: '$items' },
            {
              $group: {
                _id: '$items.name',
                qtySold: { $sum: '$items.qty' },
                revenue: { $sum: '$items.lineTotal' },
                lastVariant: { $first: '$items.variantName' },
                itemType: { $first: '$items.itemType' },
              },
            },
            { $sort: { qtySold: -1, revenue: -1 } },
            { $limit: 5 },
          ],
        },
      },
    ]),
    Order.aggregate([
      {
        $project: {
          status: 1,
          paymentMethod: 1,
          paymentStatus: 1,
          createdAt: 1,
          isLocal: isLocalCond,
        },
      },
      {
        $group: {
          _id: null,
          webPendingCount: {
            $sum: {
              $cond: [
                { $and: [{ $not: ['$isLocal'] }, { $eq: ['$status', 'pending'] }] },
                1,
                0,
              ],
            },
          },
          webProcessingCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $not: ['$isLocal'] },
                    { $in: ['$status', ['confirmed', 'preparing']] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          webOutForDeliveryCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $not: ['$isLocal'] },
                    { $eq: ['$status', 'out_for_delivery'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          pendingVerifyCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$status', 'cancelled'] },
                    { $ne: ['$status', 'delivered'] },
                    { $ne: ['$paymentMethod', 'cod'] },
                    { $ne: ['$paymentStatus', 'paid'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          localOpenCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    '$isLocal',
                    { $not: [{ $in: ['$status', ['delivered', 'cancelled']] }] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Order.find({
      status: { $nin: ['delivered', 'cancelled'] },
      $or: [{ orderChannel: 'local' }, { orderType: 'dine_in' }],
    })
      .sort({ createdAt: -1 })
      .limit(60)
      .lean(),
    Order.find({
      $or: [{ orderChannel: 'local' }, { orderType: 'dine_in' }],
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    Order.find(selectedMatch || {})
      .sort({ createdAt: -1 })
      .limit(5)
      .select('orderCode orderChannel orderType tableNumber customer.name totalAmount status paymentMethod paymentStatus createdAt')
      .lean(),
    TableRequest.find({ status: 'pending' })
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  const facet = salesFacet[0] || {};
  const selectedStats = formatBucket(facet.selected);

  return {
    period,
    activeStats: selectedStats,
    periods: {
      [period]: selectedStats,
    },
    live: liveAgg[0] || {
      webPendingCount: 0,
      webProcessingCount: 0,
      webOutForDeliveryCount: 0,
      pendingVerifyCount: 0,
      localOpenCount: 0,
    },
    topDishes: (facet.topDishes || []).map((d) => ({
      name: d._id,
      qtySold: d.qtySold,
      revenue: d.revenue,
      variant: d.lastVariant || '',
      itemType: d.itemType || 'product',
    })),
    recentOrders,
    openLocalOrders,
    recentLocalOrders,
    pendingTableRequests,
  };
};
