export const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const ORDER_TYPE_LABELS = {
  delivery: 'Delivery',
  takeaway: 'Takeaway',
  dine_in: 'Dine-In',
};

export const PAYMENT_METHOD_LABELS = {
  cod: 'Cash on Delivery',
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank Transfer',
};

export const PAYMENT_STATUS_LABELS = {
  unpaid: 'Unpaid',
  pending_verification: 'Verify Proof',
  paid: 'Paid',
  rejected: 'Rejected',
};

// Format phone nicely for display (03001234567 -> 0300-1234567)
export const formatPhoneDisplay = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('03')) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return phone || '—';
};

// Format tel: link for 1-tap calling on phone
export const formatTelLink = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  return digits ? `tel:${digits}` : null;
};

// Convert Pakistani mobile (03XXXXXXXXX) into international 923XXXXXXXXX for wa.me
export const formatWhatsAppNumber = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('03')) {
    return `92${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('923')) {
    return digits;
  }
  return null;
};

// Build optional 1-tap WhatsApp message URL (returns null if number isn't valid WhatsApp mobile)
export const buildWhatsAppUrl = (order, customStatus = null) => {
  const waNum = formatWhatsAppNumber(order?.customer?.phone);
  if (!waNum) return null;

  const status = customStatus || order.status;
  const name = order.customer?.name || 'Customer';
  const code = order.orderCode || '';
  const total = Number(order.totalAmount || 0).toLocaleString();

  const statusLineMap = {
    pending: `we received your order #${code} (Rs. ${total}). Calling shortly to confirm!`,
    confirmed: `your order #${code} (Rs. ${total}) has been CONFIRMED and sent to our kitchen!`,
    preparing: `your order #${code} is now being freshly PREPARED on charcoal!`,
    out_for_delivery:
      order.orderType === 'delivery'
        ? `your order #${code} (Rs. ${total}) is OUT FOR DELIVERY to ${order.customer?.area || 'your address'}.`
        : `your order #${code} (Rs. ${total}) is READY!`,
    delivered: `your order #${code} has been DELIVERED. Thank you for choosing Khyber Shinwari Tikka!`,
    cancelled: `your order #${code} has been cancelled.${order.cancelReason ? ` Reason: ${order.cancelReason}` : ''}`,
  };

  const body = `Assalam-o-Alaikum ${name}! At Khyber Shinwari Tikka, ${
    statusLineMap[status] || `your order #${code} status is now: ${STATUS_LABELS[status] || status}.`
  }`;

  return `https://wa.me/${waNum}?text=${encodeURIComponent(body)}`;
};

// Build optional local SIM SMS link (sms:)
export const buildSmsUrl = (order) => {
  const digits = String(order?.customer?.phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const text = `Khyber Shinwari Tikka: Order #${order.orderCode} (Rs. ${Number(
    order.totalAmount || 0
  ).toLocaleString()}) is ${STATUS_LABELS[order.status] || order.status}.`;
  return `sms:${digits}?body=${encodeURIComponent(text)}`;
};

// Format date/time cleanly in local PKT display
export const formatOrderTime = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  return d.toLocaleString('en-PK', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

// Check if online payment (Easypaisa / JazzCash / Bank) still needs Admin verification
export const needsPaymentVerification = (order) => {
  if (!order) return false;
  return (
    order.status !== 'cancelled' &&
    order.status !== 'delivered' &&
    order.paymentMethod !== 'cod' &&
    order.paymentStatus !== 'paid'
  );
};

// Check if order is a first-time COD customer awaiting confirmation
export const needsNewCodConfirmation = (order) => {
  if (!order) return false;
  return (
    order.status === 'pending' &&
    order.paymentMethod === 'cod' &&
    Boolean(order.isNewCustomer)
  );
};

// Guided 1-by-1 workflow config for non-technical Admin/Cashier
export const getNextStepConfig = (order) => {
  if (!order) return null;

  switch (order.status) {
    case 'pending': {
      if (needsPaymentVerification(order)) {
        return {
          nextStatus: 'confirmed',
          buttonLabel: 'Verify Payment First',
          requiresPaymentFirst: true,
          stepTag: 'Payment Lock',
          hint:
            order.paymentStatus === 'rejected'
              ? 'Payment proof was rejected. Re-verify if valid, or cancel order.'
              : 'Verify Easypaisa / JazzCash / Bank screenshot & TID before confirming.',
        };
      }
      if (needsNewCodConfirmation(order)) {
        return {
          nextStatus: 'confirmed',
          buttonLabel: 'Verify Call & Confirm',
          requiresNewCodConfirm: true,
          stepTag: 'Step 1 of 4 · New Customer',
          hint: 'First-time COD customer — call to confirm order is real.',
        };
      }
      return {
        nextStatus: 'confirmed',
        buttonLabel: 'Confirm Order',
        stepTag: 'Step 1 of 4',
        hint: 'Ready to confirm and send to kitchen.',
      };
    }
    case 'confirmed':
      return {
        nextStatus: 'preparing',
        buttonLabel: 'Start Preparing',
        stepTag: 'Step 2 of 4',
        hint: 'Print the Kitchen Slip (KOT) for the chef, then tap Start Preparing.',
      };
    case 'preparing':
      if (order.orderType === 'delivery') {
        return {
          nextStatus: 'out_for_delivery',
          buttonLabel: 'Out for Delivery',
          stepTag: 'Step 3 of 4',
          hint: 'Print Customer Bill for the rider and dispatch the order.',
        };
      }
      return {
        nextStatus: 'delivered',
        buttonLabel: 'Mark Delivered / Served',
        stepTag: 'Final Step',
        hint: 'Print Customer Bill and hand order to the customer.',
      };
    case 'out_for_delivery':
      return {
        nextStatus: 'delivered',
        buttonLabel: 'Mark Delivered',
        stepTag: 'Final Step',
        hint:
          order.paymentMethod === 'cod'
            ? `Collect Rs. ${Number(order.totalAmount || 0).toLocaleString()} cash & mark delivered.`
            : 'Confirm rider delivered the order.',
      };
    default:
      return null;
  }
};
