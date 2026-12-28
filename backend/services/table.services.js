import mongoose from 'mongoose';
import Order from '../models/Order.model.js';
import TableRequest from '../models/TableRequest.model.js';
import {
  getOrCreateSettings,
  isStoreCurrentlyOpen,
} from './settings.services.js';
import {
  resolveVerifiedItems,
  createLocalOrderService,
  appendOrderItemsService,
} from './order.services.js';
import {
  emitTableUpdated,
  emitTableRequestCreated,
  emitTableRequestResolved,
  emitTablePaymentChoice,
  emitOrderUpdated,
} from '../config/socket.js';
import { uploadToCloudinary } from '../utils/cloudinary.util.js';

const PAYMENT_PROOF_FOLDER = 'khyber-shinwari/payment-proofs';

const createError = (message, statusCode = 400) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const generateFourDigitCode = (exclude = '') => {
  for (let i = 0; i < 8; i += 1) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    if (code !== exclude) return code;
  }
  return String(Math.floor(1000 + Math.random() * 9000));
};

const findTableInSettings = (settings, tableId) => {
  if (!mongoose.Types.ObjectId.isValid(String(tableId || ''))) {
    throw createError('Invalid table link. Please scan the table QR code again.', 400);
  }
  const table = (settings.tables || []).find(
    (t) => String(t._id) === String(tableId) && t.isActive !== false
  );
  if (!table) {
    throw createError('This table is not active or was removed.', 404);
  }
  return table;
};

const findOpenDineInOrder = async (tableName) => {
  const clean = String(tableName || '').trim();
  if (!clean) return null;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return Order.findOne({
    orderType: 'dine_in',
    tableNumber: { $regex: new RegExp(`^${escaped}$`, 'i') },
    status: { $nin: ['delivered', 'cancelled'] },
  }).sort({ createdAt: -1 });
};

// 1. PUBLIC: View Table State, Confirmed Bill & Waiting Items (never exposes secret code or PII)
export const getPublicTableStateService = async (tableId) => {
  const settings = await getOrCreateSettings();
  const table = findTableInSettings(settings, tableId);
  const visitVersion = Number(table.visitVersion || 1);

  const [activeOrderDoc, pendingReqDocs] = await Promise.all([
    findOpenDineInOrder(table.name),
    TableRequest.find({
      tableId: table._id,
      visitVersion,
      status: 'pending',
    })
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  const activeOrder = activeOrderDoc
    ? {
        _id: activeOrderDoc._id,
        orderCode: activeOrderDoc.orderCode,
        status: activeOrderDoc.status,
        items: (activeOrderDoc.items || []).map((it) => ({
          name: it.name,
          variantName: it.variantName || '',
          spiceLevel: it.spiceLevel || '',
          extras: (it.extras || []).map((ex) => ex.name).filter(Boolean),
          qty: it.qty,
          unitPrice: it.unitPrice,
          lineTotal: it.lineTotal,
        })),
        subtotal: activeOrderDoc.subtotal || 0,
        discount: activeOrderDoc.discount || 0,
        taxAmount: activeOrderDoc.taxAmount || 0,
        taxRate: activeOrderDoc.taxRate || 0,
        taxMode: activeOrderDoc.taxMode || 'exclusive',
        totalAmount: activeOrderDoc.totalAmount || 0,
        paymentMethod: activeOrderDoc.paymentMethod || 'cod',
        paymentStatus: activeOrderDoc.paymentStatus || 'unpaid',
        billQrType: activeOrderDoc.billQrType || '',
        billQrAccountId: activeOrderDoc.billQrAccountId || '',
        qrPaymentChoice: activeOrderDoc.qrPaymentChoice || null,
        createdAt: activeOrderDoc.createdAt,
      }
    : null;

  // Sales psychology: hide unconfirmed price totals until Admin confirms the order
  const pendingRequests = pendingReqDocs.map((req) => ({
    _id: req._id,
    items: (req.items || []).map((it) => ({
      name: it.name,
      variantName: it.variantName || '',
      spiceLevel: it.spiceLevel || '',
      extras: (it.extras || []).map((ex) => ex.name).filter(Boolean),
      qty: it.qty,
    })),
    note: req.note || '',
    createdAt: req.createdAt,
  }));

  const paymentAccounts = (settings.paymentAccounts || [])
    .filter((acc) => acc.isActive !== false)
    .map((acc) => ({
      _id: acc._id,
      type: acc.type,
      bankName: acc.bankName,
      accountTitle: acc.accountTitle,
      accountNumber: acc.accountNumber,
      qrPayload: acc.qrPayload || '',
      qrNote: acc.qrNote || '',
    }));

  const mainWebsiteUrl = String(
    process.env.FRONTEND_URL || 'https://shinwaritikka.com'
  )
    .split(',')[0]
    .trim()
    .replace(/\/$/, '');

  return {
    table: {
      _id: table._id,
      name: table.name,
      seats: table.seats || 4,
      visitVersion,
      hasActiveOrder: Boolean(activeOrder),
    },
    activeOrder,
    pendingRequests,
    store: {
      restaurantName:
        settings.restaurantName && settings.restaurantName !== 'Khyber Shinwari Tikka'
          ? settings.restaurantName
          : 'Raees Khan Khyber Shinwari Tikka',
      isStoreOpen: settings.isStoreOpen !== false,
      isAcceptingOrders: isStoreCurrentlyOpen(settings),
      closedMessage: settings.closedMessage || '',
      phone: settings.phone || '',
      whatsapp: settings.whatsapp || '',
      mainWebsiteUrl,
      paymentAccounts,
    },
  };
};

// 2. PUBLIC: Verify 4-Digit Table Code (saved once in guest session for multi-user ordering)
export const verifyTableCodeService = async (tableId, code) => {
  const settings = await getOrCreateSettings();
  const table = findTableInSettings(settings, tableId);
  if (String(code || '').trim() !== String(table.visitCode || '').trim()) {
    throw createError(
      'Incorrect 4-digit table code. Please ask your waiter for the current code.',
      403
    );
  }
  return {
    valid: true,
    tableId: table._id,
    tableName: table.name,
    visitVersion: Number(table.visitVersion || 1),
  };
};

// 3. PUBLIC: Submit Customer Dish Request (requires 4-digit code; idempotent by requestId)
export const submitTableRequestService = async (
  tableId,
  { code, requestId, items, note = '' }
) => {
  const settings = await getOrCreateSettings();
  if (!isStoreCurrentlyOpen(settings)) {
    throw createError(
      settings.closedMessage || 'Sorry, the restaurant is currently closed.',
      400
    );
  }

  const table = findTableInSettings(settings, tableId);
  if (String(code || '').trim() !== String(table.visitCode || '').trim()) {
    throw createError(
      'Incorrect 4-digit table code. Please ask your waiter for the current code.',
      403
    );
  }

  const existing = await TableRequest.findOne({
    tableId: table._id,
    requestId: String(requestId).trim(),
  }).lean();
  if (existing) {
    return existing;
  }

  const { verifiedItems, subtotal } = await resolveVerifiedItems(items, {
    allowCustom: false,
  });

  const created = await TableRequest.create({
    tableId: table._id,
    tableName: table.name,
    visitVersion: Number(table.visitVersion || 1),
    requestId: String(requestId).trim(),
    items: verifiedItems,
    note: String(note || '').trim(),
    estimatedTotal: subtotal,
    status: 'pending',
  });

  const reqObj = created.toObject ? created.toObject() : created;
  emitTableRequestCreated(reqObj);
  emitTableUpdated(table._id, { hasPendingRequest: true });
  return reqObj;
};

// 4. ADMIN: Get All Pending Table Requests
export const getPendingTableRequestsService = async () => {
  return TableRequest.find({ status: 'pending' }).sort({ createdAt: 1 }).lean();
};

// 5. ADMIN: Approve Table Request (Pre-filled in New Order -> Creates or Appends to Active Order)
export const approveTableRequestService = async (
  requestId,
  { items, note, billQrType, billQrAccountId } = {}
) => {
  const reqDoc = await TableRequest.findById(requestId);
  if (!reqDoc) {
    throw createError('Table request not found.', 404);
  }
  if (reqDoc.status !== 'pending') {
    throw createError(`This request is already ${reqDoc.status}.`, 400);
  }

  const itemsToApprove =
    Array.isArray(items) && items.length > 0
      ? items
      : reqDoc.items.map((it) => ({
          itemType: it.itemType,
          itemId: String(it.itemId),
          variantId: it.variantId || '',
          variantName: it.variantName || '',
          spiceLevel: it.spiceLevel || '',
          extras: (it.extras || []).map((ex) => ex.name).filter(Boolean),
          qty: it.qty,
        }));

  const combinedNote = [reqDoc.note, note].filter(Boolean).join(' · ').trim();
  const activeOrder = await findOpenDineInOrder(reqDoc.tableName);

  let updatedOrder;
  let addedItems;

  if (activeOrder) {
    const result = await appendOrderItemsService(activeOrder._id, {
      items: itemsToApprove,
      notes: combinedNote,
    });
    updatedOrder = result.order;
    addedItems = result.addedItems;
  } else {
    updatedOrder = await createLocalOrderService({
      orderType: 'dine_in',
      tableNumber: reqDoc.tableName,
      customer: {
        name: reqDoc.tableName,
        phone: '',
        notes: combinedNote,
      },
      items: itemsToApprove,
      discount: 0,
      paymentMethod: 'cod',
      markPaid: false,
      billQrType: billQrType || 'easypaisa',
      billQrAccountId: billQrAccountId || '',
    });
    addedItems = updatedOrder.items;
  }

  reqDoc.status = 'approved';
  reqDoc.linkedOrderId = updatedOrder._id;
  reqDoc.resolvedAt = new Date();
  await reqDoc.save();

  emitTableRequestResolved({
    requestId: String(reqDoc._id),
    tableId: String(reqDoc.tableId),
    status: 'approved',
    orderId: String(updatedOrder._id),
  });
  emitTableUpdated(reqDoc.tableId, {
    approved: true,
    orderCode: updatedOrder.orderCode,
  });

  return {
    request: reqDoc.toObject ? reqDoc.toObject() : reqDoc,
    order: updatedOrder.toObject ? updatedOrder.toObject() : updatedOrder,
    addedItems,
  };
};

// 6. ADMIN: Reject Table Request
export const rejectTableRequestService = async (requestId, reason = '') => {
  const reqDoc = await TableRequest.findById(requestId);
  if (!reqDoc) {
    throw createError('Table request not found.', 404);
  }
  if (reqDoc.status !== 'pending') {
    throw createError(`This request is already ${reqDoc.status}.`, 400);
  }

  reqDoc.status = 'rejected';
  reqDoc.resolvedAt = new Date();
  if (reason && reason.trim()) {
    reqDoc.note = [reqDoc.note, `Rejected: ${reason.trim()}`]
      .filter(Boolean)
      .join(' · ')
      .slice(0, 250);
  }
  await reqDoc.save();

  emitTableRequestResolved({
    requestId: String(reqDoc._id),
    tableId: String(reqDoc.tableId),
    status: 'rejected',
  });
  emitTableUpdated(reqDoc.tableId, { rejected: true });

  return reqDoc.toObject ? reqDoc.toObject() : reqDoc;
};

// 7. ADMIN: Manually Rotate a Table's 4-Digit Code
export const rotateTableCodeService = async (tableId) => {
  const settings = await getOrCreateSettings();
  const table = findTableInSettings(settings, tableId);
  table.visitCode = generateFourDigitCode(table.visitCode);
  await settings.save();

  return {
    tableId: table._id,
    name: table.name,
    visitCode: table.visitCode,
  };
};

// 8. HOOK: Called when a Dine-In Order Closes (Table Becomes Free -> Rotate Code + Expire Old Sessions)
export const handleDineInOrderClosed = async (tableName) => {
  const clean = String(tableName || '').trim().toLowerCase();
  if (!clean) return;

  const settings = await getOrCreateSettings();
  const table = (settings.tables || []).find(
    (t) => t.name.trim().toLowerCase() === clean
  );
  if (!table) return;

  await TableRequest.updateMany(
    { tableId: table._id, status: 'pending' },
    { $set: { status: 'expired', resolvedAt: new Date() } }
  );

  table.visitCode = generateFourDigitCode(table.visitCode);
  table.visitVersion = Number(table.visitVersion || 1) + 1;
  await settings.save();

  emitTableUpdated(table._id, {
    visitClosed: true,
    visitVersion: table.visitVersion,
  });
};

// 9. HOOK: Notify Connected Phones When Reception Creates/Updates a Dine-In Order
export const emitTableUpdatedForTableName = async (tableName, payload = {}) => {
  const clean = String(tableName || '').trim().toLowerCase();
  if (!clean) return;
  const settings = await getOrCreateSettings();
  const table = (settings.tables || []).find(
    (t) => t.name.trim().toLowerCase() === clean
  );
  if (table) {
    emitTableUpdated(table._id, payload);
  }
};

// 10. PUBLIC: Guest Selects Payment Method (Cash / Card / Online) & Optional Proof on QR Table
export const submitTablePaymentChoiceService = async (
  tableId,
  { code, method, accountType = '', accountLabel = '', transactionId = '' },
  file = null
) => {
  const settings = await getOrCreateSettings();
  const table = findTableInSettings(settings, tableId);

  const cleanCode = String(code || '').trim();
  if (!cleanCode || cleanCode !== String(table.visitCode || '').trim()) {
    throw createError('Invalid table code. Please ask your waiter for the 4-digit code.', 403);
  }

  const cleanMethod = String(method || '').trim().toLowerCase();
  if (!['cash', 'card', 'online'].includes(cleanMethod)) {
    throw createError('Please choose Cash, Card, or Online payment.', 400);
  }

  const order = await findOpenDineInOrder(table.name);
  if (!order) {
    throw createError('No active confirmed order found for this table yet.', 404);
  }

  let proofUrl = order.qrPaymentChoice?.proofUrl || '';
  let proofPublicId = order.qrPaymentChoice?.proofPublicId || '';

  if (file?.buffer) {
    const uploaded = await uploadToCloudinary(file.buffer, PAYMENT_PROOF_FOLDER);
    proofUrl = uploaded.url;
    proofPublicId = uploaded.publicId;
  }

  order.qrPaymentChoice = {
    method: cleanMethod,
    accountType: cleanMethod === 'online' ? String(accountType || '').trim() : '',
    accountLabel: cleanMethod === 'online' ? String(accountLabel || '').trim() : '',
    transactionId: cleanMethod === 'online' ? String(transactionId || '').trim() : '',
    proofUrl: cleanMethod === 'online' ? proofUrl : '',
    proofPublicId: cleanMethod === 'online' ? proofPublicId : '',
    submittedAt: new Date(),
  };

  await order.save();

  emitOrderUpdated(order);
  emitTablePaymentChoice({
    tableId: table._id,
    tableName: table.name,
    orderId: order._id,
    orderCode: order.orderCode,
    method: cleanMethod,
    accountLabel: order.qrPaymentChoice.accountLabel,
    hasProof: Boolean(proofUrl || transactionId),
    transactionId: order.qrPaymentChoice.transactionId,
  });
  emitTableUpdated(table._id, { paymentChoiceUpdated: true });

  return {
    orderId: order._id,
    orderCode: order.orderCode,
    qrPaymentChoice: order.qrPaymentChoice,
  };
};

// 11. PUBLIC: List All Active Tables with Free / Busy Status (for root table.shinwaritikka.com)
export const getPublicTablesListService = async () => {
  const settings = await getOrCreateSettings();
  const openOrders = await Order.find({
    orderType: 'dine_in',
    status: { $nin: ['delivered', 'cancelled'] },
  })
    .select('tableNumber')
    .lean();

  const busySet = new Set(
    openOrders
      .map((o) => String(o.tableNumber || '').trim().toLowerCase())
      .filter(Boolean)
  );

  const tables = (settings.tables || [])
    .filter((t) => t.isActive !== false)
    .map((t) => ({
      _id: t._id,
      name: t.name,
      seats: t.seats || 4,
      isBusy: busySet.has(String(t.name || '').trim().toLowerCase()),
    }));

  const mainWebsiteUrl = String(
    process.env.FRONTEND_URL || 'https://shinwaritikka.com'
  )
    .split(',')[0]
    .trim()
    .replace(/\/$/, '');

  return {
    restaurantName:
      settings.restaurantName && settings.restaurantName !== 'Khyber Shinwari Tikka'
        ? settings.restaurantName
        : 'Raees Khan Khyber Shinwari Tikka',
    tables,
    mainWebsiteUrl,
    isAcceptingOrders: isStoreCurrentlyOpen(settings),
  };
};
