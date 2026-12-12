import Order from '../models/Order.model.js';
import { getOrCreateSettings } from './settings.services.js';
import { emitOrderUpdated } from '../config/socket.js';
import {
  KPRA_LIVE_INVOICE_URL,
  KPRA_LIVE_CREDIT_NOTE_URL,
  buildKpraQrUrl,
  formatKpraDateTime,
  getActiveKpraCredentials,
  postKpraJson,
  encryptSecret,
} from '../utils/kpra.util.js';

const delayMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const syncOrderToKpra = async (orderId) => {
  // Atomic lock prevents duplicate invoice submissions for the same order
  const lockedOrder = await Order.findOneAndUpdate(
    {
      _id: orderId,
      'kpra.applicable': true,
      'kpra.syncStatus': { $in: ['pending', 'failed'] },
      status: { $ne: 'cancelled' },
    },
    {
      $set: { 'kpra.syncStatus': 'syncing', 'kpra.lastError': '' },
      $inc: { 'kpra.attempts': 1 },
    },
    { returnDocument: 'after' }
  ).lean();

  if (!lockedOrder) return null;

  const settings = await getOrCreateSettings();
  const { mode, ntn, posId, key } = getActiveKpraCredentials(settings);

  if (!posId || !key) {
    const updated = await Order.findByIdAndUpdate(
      orderId,
      {
        $set: {
          'kpra.syncStatus': 'failed',
          'kpra.mode': mode,
          'kpra.lastError': `Missing KPRA ${mode} POS ID or API Key in Store Settings.`,
        },
      },
      { returnDocument: 'after' }
    ).lean();
    if (updated) emitOrderUpdated(updated);
    return updated;
  }

  const invoiceNo = lockedOrder.kpra?.invoiceNo || lockedOrder.orderCode;
  const payload = {
    ...(ntn ? { ntn } : {}),
    pos_id: posId,
    key,
    invoice_no: invoiceNo,
    amount: Number(lockedOrder.taxableAmount || lockedOrder.subtotal || 0),
    tax_rate: Number(lockedOrder.taxRate || 0),
    tax_amount: Number(lockedOrder.taxAmount || 0),
    total_amount: Number(lockedOrder.totalAmount || 0),
    date_time: formatKpraDateTime(lockedOrder.createdAt || new Date()),
    payment_mode: lockedOrder.kpra?.paymentMode || 1,
  };

  let lastErrMsg = '';
  for (let tryNum = 0; tryNum < 2; tryNum += 1) {
    try {
      const { httpStatus, data } = await postKpraJson(KPRA_LIVE_INVOICE_URL, payload);
      const txId = data?.data?.transaction_id;

      if (httpStatus === 201 || httpStatus === 200 || txId) {
        const updated = await Order.findByIdAndUpdate(
          orderId,
          {
            $set: {
              'kpra.syncStatus': 'synced',
              'kpra.mode': mode,
              'kpra.invoiceNo': invoiceNo,
              'kpra.posId': posId,
              'kpra.transactionId': txId ? String(txId) : '',
              'kpra.qrUrl': buildKpraQrUrl(posId, invoiceNo),
              'kpra.lastError': '',
              'kpra.syncedAt': new Date(),
            },
          },
          { returnDocument: 'after' }
        ).lean();
        if (updated) emitOrderUpdated(updated);
        return updated;
      }

      lastErrMsg = data?.message || `KPRA rejected invoice (HTTP ${httpStatus})`;
      // Do not immediately retry 4xx validation/auth errors
      if (httpStatus >= 400 && httpStatus < 500) break;
    } catch (err) {
      lastErrMsg = err?.name === 'AbortError' ? 'KPRA request timed out' : err.message;
    }

    if (tryNum === 0) await delayMs(5000);
  }

  const failedOrder = await Order.findByIdAndUpdate(
    orderId,
    {
      $set: {
        'kpra.syncStatus': 'failed',
        'kpra.mode': mode,
        'kpra.invoiceNo': invoiceNo,
        'kpra.posId': posId,
        'kpra.lastError': lastErrMsg || 'Unable to reach KPRA server',
      },
    },
    { returnDocument: 'after' }
  ).lean();

  if (failedOrder) emitOrderUpdated(failedOrder);
  return failedOrder;
};

export const sendCreditNoteForOrder = async (orderId, reason = 'Order cancelled') => {
  const order = await Order.findById(orderId).lean();
  if (!order || order.kpra?.syncStatus !== 'synced') return null;
  if (order.kpra?.creditNoteStatus === 'synced') return order;

  const settings = await getOrCreateSettings();
  const mode = order.kpra?.mode === 'production' ? 'production' : 'sandbox';
  const bucket = settings?.kpra?.[mode] || {};
  const { ntn, posId, key } = getActiveKpraCredentials({ kpra: { mode, [mode]: bucket } });

  if (!posId || !key) {
    const failed = await Order.findByIdAndUpdate(
      orderId,
      {
        $set: {
          'kpra.creditNoteStatus': 'failed',
          'kpra.creditNoteError': `Missing KPRA ${mode} credentials for credit note.`,
        },
      },
      { returnDocument: 'after' }
    ).lean();
    if (failed) emitOrderUpdated(failed);
    return failed;
  }

  const invoiceNo = order.kpra?.invoiceNo || order.orderCode;
  const creditNoteNo = order.kpra?.creditNoteNo || `CN-${invoiceNo}`;
  const payload = {
    ...(ntn ? { ntn } : {}),
    pos_id: posId,
    key,
    invoice_no: invoiceNo,
    credit_note_no: creditNoteNo,
    note_type: 'full',
    reason: String(reason || 'Order cancelled').slice(0, 180),
    amount: Number(order.taxableAmount || order.subtotal || 0),
    tax_rate: Number(order.taxRate || 0),
    tax_amount: Number(order.taxAmount || 0),
    total_amount: Number(order.totalAmount || 0),
    note_date: formatKpraDateTime(new Date()),
  };

  try {
    const { httpStatus, data } = await postKpraJson(KPRA_LIVE_CREDIT_NOTE_URL, payload);
    const txId = data?.data?.transaction_id;
    if (httpStatus === 201 || httpStatus === 200 || httpStatus === 409) {
      const updated = await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            'kpra.creditNoteStatus': 'synced',
            'kpra.creditNoteNo': creditNoteNo,
            'kpra.creditNoteTransactionId': txId ? String(txId) : '',
            'kpra.creditNoteError': '',
            'kpra.creditNoteSyncedAt': new Date(),
          },
        },
        { returnDocument: 'after' }
      ).lean();
      if (updated) emitOrderUpdated(updated);
      return updated;
    }

    const failed = await Order.findByIdAndUpdate(
      orderId,
      {
        $set: {
          'kpra.creditNoteStatus': 'failed',
          'kpra.creditNoteNo': creditNoteNo,
          'kpra.creditNoteError': data?.message || `KPRA Credit Note HTTP ${httpStatus}`,
        },
      },
      { returnDocument: 'after' }
    ).lean();
    if (failed) emitOrderUpdated(failed);
    return failed;
  } catch (err) {
    const failed = await Order.findByIdAndUpdate(
      orderId,
      {
        $set: {
          'kpra.creditNoteStatus': 'failed',
          'kpra.creditNoteNo': creditNoteNo,
          'kpra.creditNoteError': err.message || 'Network error sending credit note',
        },
      },
      { returnDocument: 'after' }
    ).lean();
    if (failed) emitOrderUpdated(failed);
    return failed;
  }
};

export const retryPendingKpraSyncs = async () => {
  try {
    const pendingInvoices = await Order.find({
      'kpra.applicable': true,
      'kpra.syncStatus': 'failed',
      'kpra.attempts': { $lt: 12 },
      status: { $ne: 'cancelled' },
    })
      .select('_id')
      .limit(10)
      .lean();

    for (const row of pendingInvoices) {
      await syncOrderToKpra(row._id);
    }

    const pendingCredits = await Order.find({
      'kpra.syncStatus': 'synced',
      'kpra.creditNoteStatus': 'failed',
    })
      .select('_id cancelReason')
      .limit(10)
      .lean();

    for (const row of pendingCredits) {
      await sendCreditNoteForOrder(row._id, row.cancelReason || 'Order cancelled');
    }
  } catch (err) {
    console.error('KPRA Background Retry Error:', err.message);
  }
};

export const testKpraConnectionService = async (credentialsInput = {}) => {
  const settings = await getOrCreateSettings();
  const saved = getActiveKpraCredentials(settings);

  const ntn =
    credentialsInput.ntn !== undefined ? String(credentialsInput.ntn).trim() : saved.ntn;
  const posId =
    credentialsInput.posId !== undefined ? String(credentialsInput.posId).trim() : saved.posId;
  const key =
    credentialsInput.key !== undefined && String(credentialsInput.key).trim()
      ? String(credentialsInput.key).trim()
      : saved.key;

  if (!posId || !key) {
    return {
      ok: false,
      verified: false,
      message: 'Please enter both KPRA POS ID and RIMS API Key first.',
    };
  }

  try {
    const { httpStatus, data } = await postKpraJson(KPRA_LIVE_INVOICE_URL, {
      ...(ntn ? { ntn } : {}),
      pos_id: posId,
      key,
      invoice_no: `PING-${Date.now()}`,
      amount: 0,
      tax_rate: 0,
      tax_amount: 0,
      total_amount: 0,
      date_time: formatKpraDateTime(new Date()),
    });

    if (httpStatus === 401 || httpStatus === 403 || httpStatus >= 500) {
      if (settings.kpra) {
        settings.kpra.verified = false;
        settings.kpra.enabled = false;
        await settings.save();
      }
      return {
        ok: false,
        verified: false,
        message:
          data?.message ||
          `KPRA rejected credentials (HTTP ${httpStatus}). Check your POS ID and RIMS API Key.`,
      };
    }

    if (!settings.kpra) settings.kpra = {};
    settings.kpra.mode = 'production';
    settings.kpra.verified = true;
    settings.kpra.production = {
      ntn,
      posId,
      keyEncrypted: encryptSecret(key),
    };
    await settings.save();

    return {
      ok: true,
      verified: true,
      message: `KPRA credentials verified (HTTP ${httpStatus}). You can now turn Tax & KPRA ON and save.`,
    };
  } catch (err) {
    return {
      ok: false,
      verified: false,
      message: `Could not reach KPRA server: ${err.message}`,
    };
  }
};
