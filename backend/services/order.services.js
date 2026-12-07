import Order from '../models/Order.model.js';
import Customer from '../models/Customer.model.js';
import Product from '../models/Product.model.js';
import Deal from '../models/Deal.model.js';
import Drink from '../models/Drink.model.js';
import { getOrCreateSettings, isStoreCurrentlyOpen } from './settings.services.js';
import { uploadToCloudinary } from '../utils/cloudinary.util.js';

const PAYMENT_PROOF_FOLDER = 'khyber-shinwari/payment-proofs';

// Normalize phone number (e.g. "0300-1234567" -> "03001234567") so duplicates never happen
const normalizePhone = (phone = '') => phone.replace(/\D/g, '');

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

// Helper: Clean HTTP error builder
const createError = (message, statusCode = 400) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

// ============================================================================
// 1. PUBLIC: PLACE NEW ORDER (Server-Side Verification & Pricing)
// ============================================================================
export const placeOrderService = async (data, file) => {
  const cleanPhone = normalizePhone(data.customer.phone);

  // STEP 1: Load Store Settings & Check if Store Gate / Business Hours allow orders
  const settings = await getOrCreateSettings();
  if (!isStoreCurrentlyOpen(settings)) {
    throw createError(
      settings.closedMessage || 'Sorry, the restaurant is currently closed.',
      400
    );
  }

  // STEP 2: Anti-Spam Check — Is this phone number blocked?
  let customerRecord = await Customer.findOne({ phone: cleanPhone });
  if (customerRecord?.isBlocked) {
    throw createError(
      'Unable to place order with this phone number. Please call the restaurant.',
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

  // STEP 5: Server-Side Price Calculation (NEVER trust prices from browser!)
  const verifiedItems = [];
  let subtotal = 0;

  for (const cartItem of data.items) {
    if (cartItem.itemType === 'product') {
      const product = await Product.findById(cartItem.itemId).lean();
      if (!product || !product.isAvailable) {
        throw createError(`"${cartItem.variantName || 'Item'}" is currently unavailable.`, 400);
      }

      // Find exact portion/variant on server
      const variant = product.variants.find(
        (v) =>
          (cartItem.variantId && String(v._id) === cartItem.variantId) ||
          v.name.toLowerCase() === cartItem.variantName.toLowerCase()
      );
      if (!variant || variant.isAvailable === false) {
        throw createError(`Selected portion of "${product.name}" is unavailable.`, 400);
      }

      // Verify any selected extras (e.g., Desi Ghee Tadka, Raita) from DB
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

      // NOTE: Drink schema uses "size" (e.g., "1.5 Ltr") instead of "name"
      const variant = drink.variants.find(
        (v) =>
          (cartItem.variantId && String(v._id) === cartItem.variantId) ||
          v.size.toLowerCase() === cartItem.variantName.toLowerCase()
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

  const totalAmount = subtotal + deliveryFee;

  // STEP 6: Payment & Max COD Rules
  let paymentStatus = 'unpaid';
  let paymentProof = { url: '', publicId: '', transactionId: data.transactionId || '' };

  if (data.paymentMethod === 'cod') {
    if (!settings.codEnabled) {
      throw createError('Cash on Delivery is currently disabled. Please pay online.', 400);
    }
    if (settings.maxCodAmount > 0 && totalAmount > settings.maxCodAmount) {
      throw createError(
        `Orders above Rs. ${settings.maxCodAmount.toLocaleString()} require Easypaisa, JazzCash, or Bank payment.`,
        400
      );
    }
  } else {
    // Online Payment (Easypaisa / JazzCash / Bank): require either a Screenshot OR Transaction ID
    if (!file && !data.transactionId) {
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

  // STEP 7: Save or Update Customer Profile (Personal Recognition + Trust Status)
  const isNewCustomer = !customerRecord || customerRecord.completedOrders === 0;

  await Customer.findOneAndUpdate(
    { phone: cleanPhone },
    {
      $set: {
        name: data.customer.name,
        ...(data.orderType === 'delivery'
          ? { lastArea: data.customer.area, lastAddress: data.customer.address }
          : {}),
      },
      $setOnInsert: { completedOrders: 0, isBlocked: false },
    },
    { upsert: true, returnDocument: 'after' }
  );

  // STEP 8: Create Order with unique orderCode
  const orderCode = await generateOrderCode();

  const order = await Order.create({
    orderCode,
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
    items: verifiedItems,
    subtotal,
    deliveryFee,
    discount: 0,
    totalAmount,
    paymentMethod: data.paymentMethod,
    paymentStatus,
    paymentProof,
    status: 'pending',
    statusHistory: [{ status: 'pending', at: new Date() }],
  });

  return order;
};

// ============================================================================
// 2. PUBLIC: LIVE TRACK ORDER BY CODE (e.g. KST-1001)
// ============================================================================
export const trackOrderService = async (orderCode) => {
  // Use .select() so we only expose safe tracking details (not internal flags/publicId)
  return await Order.findOne({ orderCode: orderCode.trim().toUpperCase() })
    .select(
      'orderCode orderType tableNumber customer.name customer.area items subtotal deliveryFee discount totalAmount paymentMethod paymentStatus status statusHistory cancelReason createdAt'
    )
    .lean();
};

// ============================================================================
// 3. PUBLIC: PERSONAL RECOGNITION BY PHONE (No Password Needed)
// ============================================================================
export const getCustomerProfileService = async (phone) => {
  const cleanPhone = normalizePhone(phone);
  const customer = await Customer.findOne({ phone: cleanPhone })
    .select('name phone lastArea lastAddress completedOrders')
    .lean();

  if (!customer) return null;

  const recentOrders = await Order.find({ 'customer.phone': cleanPhone })
    .select('orderCode totalAmount status createdAt items')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  return { customer, recentOrders };
};

// ============================================================================
// 4. ADMIN: LIST ORDERS WITH FILTERS & COUNTS
// ============================================================================
export const getAdminOrdersService = async (filters = {}) => {
  const query = {};

  if (filters.status && filters.status !== 'all') {
    query.status = filters.status;
  }
  if (filters.orderType && filters.orderType !== 'all') {
    query.orderType = filters.orderType;
  }
  if (filters.search) {
    const regex = { $regex: filters.search.trim(), $options: 'i' };
    query.$or = [
      { orderCode: regex },
      { 'customer.name': regex },
      { 'customer.phone': regex },
    ];
  }

  const [orders, counts] = await Promise.all([
    Order.find(query).sort({ createdAt: -1 }).limit(200).lean(),
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const statusCounts = counts.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  // Attach isCustomerBlocked status so Admin knows which numbers are blocked
  const phones = [...new Set(orders.map((o) => o.customer?.phone).filter(Boolean))];
  const blockedDocs = phones.length
    ? await Customer.find({ phone: { $in: phones }, isBlocked: true })
        .select('phone')
        .lean()
    : [];
  const blockedSet = new Set(blockedDocs.map((c) => c.phone));

  const enrichedOrders = orders.map((order) => ({
    ...order,
    isCustomerBlocked: blockedSet.has(order.customer?.phone),
  }));

  return { orders: enrichedOrders, statusCounts };
};

// ============================================================================
// 5. ADMIN: UPDATE ORDER STATUS (+ Mark Customer Trusted on Delivery)
// ============================================================================
export const updateOrderStatusService = async (orderId, { status, cancelReason }) => {
  const order = await Order.findById(orderId);
  if (!order) throw createError('Order not found', 404);

  if (order.status === 'delivered' || order.status === 'cancelled') {
    throw createError(`Order is already ${order.status} and cannot be changed.`, 400);
  }

  // Enforce online payment verification before confirming/preparing/delivering
  if (
    status !== 'cancelled' &&
    order.paymentMethod !== 'cod' &&
    order.paymentStatus !== 'paid'
  ) {
    throw createError(
      'Please verify & mark the online payment as Paid before confirming this order.',
      400
    );
  }

  order.status = status;
  order.statusHistory.push({ status, at: new Date() });

  if (status === 'cancelled' && cancelReason) {
    order.cancelReason = cancelReason;
  }

  // When delivered: mark COD as paid & upgrade Customer to "Trusted" (completedOrders + 1)
  if (status === 'delivered') {
    if (order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
    }
    await Customer.findOneAndUpdate(
      { phone: order.customer.phone },
      { $inc: { completedOrders: 1 } }
    );
  }

  await order.save();
  return order;
};

// ============================================================================
// 6. ADMIN: VERIFY OR REJECT ONLINE PAYMENT PROOF
// ============================================================================
export const verifyOrderPaymentService = async (orderId, paymentStatus) => {
  const order = await Order.findById(orderId);
  if (!order) throw createError('Order not found', 404);

  order.paymentStatus = paymentStatus;
  await order.save();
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