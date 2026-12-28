export const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Processing',
  preparing: 'Processing',
  out_for_delivery: 'On the Way',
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
  card: 'Card',
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank Transfer',
};

// Context-aware payment label (avoids calling Dine-In Cash "Cash on Delivery")
export const formatPaymentMethodLabel = (paymentMethod, orderType, orderChannel) => {
  if (paymentMethod === 'cod') {
    if (orderType === 'dine_in') return 'Cash (After Meal)';
    if (orderChannel === 'local') return 'Cash';
    if (orderType === 'takeaway') return 'Cash at Pickup';
    return 'Cash on Delivery';
  }
  return PAYMENT_METHOD_LABELS[paymentMethod] || paymentMethod;
};

export const PAYMENT_STATUS_LABELS = {
  unpaid: 'Unpaid',
  pending_verification: 'Check Slip',
  paid: 'Paid',
  rejected: 'Slip Rejected',
};

// Plain-language customer history and any action needed before accepting.
export const getCustomerTrustBadge = (order) => {
  if (!order || (order.orderChannel === 'local' && !order.customer?.phone)) return null;
  if (order.isCustomerBlocked) {
    return { tone: 'blocked', icon: 'blocked', label: 'Blocked customer', description: 'This phone number is blocked.' };
  }

  const count = Number(order.customerCompletedOrders);
  const history = Number.isFinite(count) && count > 0
    ? `${count} completed order${count === 1 ? '' : 's'}`
    : 'No completed orders recorded';
  const online = order.orderChannel !== 'local';
  const reasons = [];
  if (order.isNewCustomer) reasons.push('New customer');
  if (online && !order.isNewCustomer && order.deviceVerified === false) reasons.push('Unverified device');
  if (online && order.addressChanged) reasons.push('Delivery address changed');

  if (reasons.length) {
    const needsCall = online && order.status === 'pending';
    return {
      tone: needsCall ? 'new-cust' : 'neutral',
      icon: needsCall ? 'warn' : 'info',
      label: needsCall ? 'Call to confirm' : reasons[0],
      description: needsCall ? reasons.join(' · ') : [history, ...reasons.slice(1)].join(' · '),
    };
  }
  return {
    tone: count > 0 ? 'trusted' : 'neutral',
    icon: count > 0 ? 'ok' : 'info',
    label: count > 0 ? 'Returning customer' : 'Customer history',
    description: history,
  };
};

// 1-Glance Payment Badge (clean & non-repetitive — no "Cash on Delivery · Unpaid")
export const formatQuickPaymentBadge = (order) => {
  if (!order) return '';
  if (order.paymentMethod === 'cod') {
    if (order.paymentStatus === 'paid') return 'Cash · Paid ✓';
    if (order.orderType === 'dine_in' || order.orderChannel === 'local') return 'Cash at Counter';
    if (order.orderType === 'takeaway') return 'Cash at Pickup';
    return 'Cash on Delivery';
  }
  const method = PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod;
  if (order.paymentStatus === 'paid') return `${method} · Paid ✓`;
  if (order.paymentStatus === 'pending_verification') return `${method} · Check Slip`;
  if (order.paymentStatus === 'rejected') return `${method} · Slip Rejected`;
  return `${method} · Unpaid`;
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
  const rawName = (order.customer?.name || '').trim();
  const name =
    rawName && rawName !== 'Walk-In Guest' && rawName !== order.tableNumber
      ? rawName
      : 'Customer';
  const code = order.orderCode || '';
  const total = Number(order.totalAmount || 0).toLocaleString();

  let body;

  if (status === 'pending') {
    const typeLabel =
      order.orderType === 'dine_in' && order.tableNumber
        ? `Dine-In (${order.tableNumber})`
        : ORDER_TYPE_LABELS[order.orderType] || 'Delivery';
    const timeStr = formatOrderTime(order.createdAt);

    const itemLines = (order.items || [])
      .map((it) => {
        const variant = it.variantName ? ` (${it.variantName})` : '';
        const lineAmt = Number(it.lineTotal ?? Number(it.unitPrice || 0) * Number(it.qty || 1)).toLocaleString();
        const subNotes = [
          it.spiceLevel ? `Spice: ${it.spiceLevel}` : '',
          it.extras?.length ? `+ ${it.extras.map((e) => e.name).join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' | ');
        return `• ${it.qty}x ${it.name}${variant} — Rs. ${lineAmt}${
          subNotes ? `\n   _(${subNotes})_` : ''
        }`;
      })
      .join('\n');

    const payMethod = formatPaymentMethodLabel(
      order.paymentMethod,
      order.orderType,
      order.orderChannel
    );
    const payState = PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus;

    const billLines = [
      `💵 Subtotal: Rs. ${Number(order.subtotal || 0).toLocaleString()}`,
      order.orderType === 'delivery'
        ? `🛵 Delivery: ${
            Number(order.deliveryFee || 0) > 0
              ? `Rs. ${Number(order.deliveryFee).toLocaleString()}`
              : 'FREE'
          }`
        : '',
      Number(order.taxAmount || 0) > 0
        ? `🧾 Tax (${order.taxRate || 0}%): Rs. ${Number(order.taxAmount).toLocaleString()}`
        : '',
      Number(order.discount || 0) > 0
        ? `🏷️ Discount: -Rs. ${Number(order.discount).toLocaleString()}`
        : '',
      `💰 *Total Bill: Rs. ${total}*`,
      `💳 Payment: ${payMethod} (${payState})`,
    ].filter(Boolean);

    const deliveryLines = [
      order.orderType === 'delivery' && (order.customer?.area || order.customer?.address)
        ? `📍 Address: ${[order.customer.area, order.customer.address].filter(Boolean).join(' — ')}`
        : '',
      order.customer?.notes ? `📝 Note: ${order.customer.notes}` : '',
    ].filter(Boolean);

    const trackUrl = code
      ? `https://shinwaritikka.com/profile?order=${encodeURIComponent(code)}`
      : 'https://shinwaritikka.com/profile';

    body = [
      `Assalam-o-Alaikum ${name}! 👋`,
      `🧾 *RAEES KHAN KHYBER SHINWARI TIKKA — ORDER BILL*`,
      `🔖 Order: *#${code}* · ${typeLabel}${timeStr ? `\n⏰ Time: ${timeStr}` : ''}`,
      '',
      `🍽️ *Items:*`,
      itemLines || '• Order items received',
      '',
      billLines.join('\n'),
      ...(deliveryLines.length ? ['', deliveryLines.join('\n')] : []),
      '',
      `🔗 You can track your order here:\n${trackUrl}`,
    ].join('\n');
  } else if (status === 'confirmed' || status === 'preparing') {
    const trackUrl = `https://shinwaritikka.com/profile?order=${encodeURIComponent(code)}`;
    body = [
      `👨‍🍳 *Raees Khan Khyber Shinwari Tikka — Order #${code}*`,
      `We have processed your order and sent it to our kitchen.`,
      `🔗 Track your order here: ${trackUrl}`,
    ].join('\n');
  } else if (status === 'out_for_delivery') {
    const trackUrl = `https://shinwaritikka.com/profile?order=${encodeURIComponent(code)}`;
    body =
      order.orderType === 'delivery'
        ? `🛵 *Raees Khan Khyber Shinwari Tikka — Order #${code}*\nYour parcel is on the way! Please be ready — the rider will soon deliver it to you. (💰 Total: Rs. ${total})\n🔗 Track your order here: ${trackUrl}`
        : `📦 *Raees Khan Khyber Shinwari Tikka — Order #${code}*\nYour order is ready for pickup at our counter! (💰 Total: Rs. ${total})\n🔗 View your order here: ${trackUrl}`;
  } else if (status === 'delivered') {
    const kpraTag =
      order.kpra?.syncStatus === 'synced' && order.kpra?.invoiceNo
        ? ` · KPRA Inv: ${order.kpra.invoiceNo}`
        : '';
    body = [
      `✅ *Raees Khan Khyber Shinwari Tikka — Order #${code}*`,
      `Thank you ${name}! Your order has been delivered (💰 Rs. ${total}${kpraTag}).`,
      `⭐ Please share your review — and don't forget to reorder anytime at:`,
      `🔗 https://shinwaritikka.com`,
    ].join('\n');
  } else if (status === 'cancelled') {
    body = `❌ *Raees Khan Khyber Shinwari Tikka — Order #${code}*\nYour order has been cancelled.${
      order.cancelReason ? ` Reason: ${order.cancelReason}.` : ''
    }\n🔗 Visit our menu anytime at: https://shinwaritikka.com`;
  } else {
    body = `📌 *Raees Khan Khyber Shinwari Tikka — Order #${code}*\nOrder status: ${
      STATUS_LABELS[status] || status
    } (💰 Total: Rs. ${total}).\n🔗 Track your order here: https://shinwaritikka.com/profile?order=${encodeURIComponent(code)}`;
  }

  return `https://api.whatsapp.com/send?phone=${waNum}&text=${encodeURIComponent(body)}`;
};

// Build optional local SIM SMS link (sms:)
export const buildSmsUrl = (order) => {
  const digits = String(order?.customer?.phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const code = order.orderCode || '';
  const total = Number(order.totalAmount || 0).toLocaleString();
  const trackUrl = `https://shinwaritikka.com/profile?order=${encodeURIComponent(code)}`;
  const textByStatus = {
    pending: `Raees Khan Khyber Shinwari Tikka: Order #${code} received (Total Rs. ${total}). Track your order here: ${trackUrl}`,
    confirmed: `Raees Khan Khyber Shinwari Tikka: We have processed your order #${code}. Track here: ${trackUrl}`,
    preparing: `Raees Khan Khyber Shinwari Tikka: We have processed your order #${code}. Track here: ${trackUrl}`,
    out_for_delivery:
      order.orderType === 'delivery'
        ? `Raees Khan Khyber Shinwari Tikka: Order #${code} (Rs. ${total}) is on the way! Please be ready. Track here: ${trackUrl}`
        : `Raees Khan Khyber Shinwari Tikka: Order #${code} (Rs. ${total}) is ready for pickup. Details: ${trackUrl}`,
    delivered: `Raees Khan Khyber Shinwari Tikka: Thank you! Order #${code} delivered. Reorder anytime at https://shinwaritikka.com`,
    cancelled: `Raees Khan Khyber Shinwari Tikka: Order #${code} has been cancelled.`,
  };
  const text =
    textByStatus[order.status] ||
    `Raees Khan Khyber Shinwari Tikka: Order #${code} (Rs. ${total}) is ${
      STATUS_LABELS[order.status] || order.status
    }.`;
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
    order.orderChannel !== 'local' &&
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

// Simplified 3-step workflow for fast kitchen/counter handling:
// Pending -> Processing (preparing) -> On the Way (delivery) -> Delivered
export const getNextStepConfig = (order) => {
  if (!order) return null;

  switch (order.status) {
    case 'pending': {
      if (needsPaymentVerification(order)) {
        return {
          nextStatus: 'preparing',
          buttonLabel: 'Verify Payment First',
          requiresPaymentFirst: true,
        };
      }
      if (needsNewCodConfirmation(order)) {
        return {
          nextStatus: 'preparing',
          buttonLabel: 'Verify Call & Process',
          requiresNewCodConfirm: true,
        };
      }
      return {
        nextStatus: 'preparing',
        buttonLabel: 'Accept & Process',
      };
    }
    case 'confirmed':
    case 'preparing':
      if (order.orderType === 'delivery') {
        return {
          nextStatus: 'out_for_delivery',
          buttonLabel: 'Send Rider (On the Way)',
        };
      }
      if (order.orderType === 'takeaway') {
        return {
          nextStatus: 'out_for_delivery',
          buttonLabel: 'Ready (On the Way)',
        };
      }
      return {
        nextStatus: 'delivered',
        buttonLabel: 'Mark Delivered',
      };
    case 'out_for_delivery':
      return {
        nextStatus: 'delivered',
        buttonLabel: 'Mark Delivered',
      };
    default:
      return null;
  }
};

// Build clean, concise 1-tap WhatsApp order summary for Admin / Cashier
export const buildAdminWhatsAppOrderUrl = (order, adminPhone = '03339585884') => {
  const waNum = formatWhatsAppNumber(adminPhone) || '923339585884';
  const headingMap = {
    delivery: 'NEW DELIVERY ORDER',
    takeaway: 'NEW PICK-UP ORDER',
    dine_in: 'NEW DINE-IN ORDER',
  };
  const heading = headingMap[order?.orderType] || 'ORDER DETAILS';
  const timeStr = formatOrderTime(order?.createdAt);
  const items = Array.isArray(order?.items) ? order.items : [];
  const total = Number(order?.totalAmount || 0).toLocaleString();

  const completedCount = Number(order?.customerCompletedOrders || 0);
  const customerTypeLine =
    completedCount > 0
      ? `🟢 Returning (${completedCount} previous ${completedCount === 1 ? 'order' : 'orders'})`
      : '🆕 New Customer';

  const customerLines = [
    order?.customer?.name ? `Name: ${order.customer.name}` : '',
    order?.customer?.phone ? `Phone: ${order.customer.phone}` : '',
    order?.orderType === 'dine_in' && order?.tableNumber
      ? `Table: ${order.tableNumber}`
      : '',
    order?.orderType === 'delivery' && order?.customer?.area
      ? `Area: ${order.customer.area}`
      : '',
    order?.orderType === 'delivery' && order?.customer?.address
      ? `Address: ${order.customer.address}`
      : '',
    order?.customer?.notes ? `Instructions: ${order.customer.notes}` : '',
  ].filter(Boolean);

  const itemBlocks = items.map((it) => {
    const variant = it.variantName ? ` (${it.variantName})` : '';
    const lineAmt = Number(
      it.lineTotal ?? Number(it.unitPrice || 0) * Number(it.qty || 1)
    ).toLocaleString();
    const extras = [
      it.spiceLevel ? `Spice: ${it.spiceLevel}` : '',
      Array.isArray(it.extras) && it.extras.length > 0
        ? `+ ${it.extras.map((e) => e.name || e).join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return `${it.qty} × ${it.name}${variant}${extras ? ` [${extras}]` : ''}\nRs. ${lineAmt}`;
  });

  const billLines = [
    `Subtotal: Rs. ${Number(order?.subtotal || 0).toLocaleString()}`,
    order?.orderType === 'delivery'
      ? `Delivery: ${
          Number(order?.deliveryFee || 0) > 0
            ? `Rs. ${Number(order.deliveryFee).toLocaleString()}`
            : 'FREE'
        }`
      : '',
    Number(order?.taxAmount || 0) > 0
      ? `Tax (${order?.taxRate || 0}%): Rs. ${Number(order.taxAmount).toLocaleString()}`
      : '',
    Number(order?.discount || 0) > 0
      ? `Discount: -Rs. ${Number(order.discount).toLocaleString()}`
      : '',
  ].filter(Boolean);

  const payMethod = formatPaymentMethodLabel(
    order?.paymentMethod,
    order?.orderType,
    order?.orderChannel
  );
  const payStatusEmoji =
    order?.paymentStatus === 'paid'
      ? '🟢 Paid'
      : order?.paymentStatus === 'pending_verification'
        ? '🟠 Verification Pending'
        : '🔴 Unpaid';

  const proofUrl = order?.paymentProof?.url || order?.qrPaymentChoice?.proofUrl || '';
  const tid = order?.paymentProof?.transactionId || order?.qrPaymentChoice?.transactionId || '';

  const paymentLines = [`Method: ${payMethod}`, `Status: ${payStatusEmoji}`];
  if (order?.paymentMethod === 'cod' && order?.paymentStatus !== 'paid') {
    paymentLines.push(`*Cash to collect: Rs. ${total}*`);
  }
  if (tid) paymentLines.push(`TID: ${tid}`);
  if (proofUrl) paymentLines.push(`Proof: ${proofUrl}`);

  const adminOrderUrl = order?.orderCode
    ? `https://admin.shinwaritikka.com/orders?order=${encodeURIComponent(order.orderCode)}`
    : 'https://admin.shinwaritikka.com/orders';

  const sections = [
    [
      `🔔 *${heading}*`,
      '*Raees Khan Khyber Shinwari Tikka*',
      '━━━━━━━━━━━━━━━━━━━━',
      '',
      `*Order:* #${order?.orderCode || ''}`,
      timeStr ? `*Received:* ${timeStr}` : '',
      order?.orderChannel !== 'local' ? `*Customer:* ${customerTypeLine}` : '',
    ]
      .filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== ''))
      .join('\n'),

    customerLines.length > 0
      ? `👤 *CUSTOMER DETAILS*\n${customerLines.join('\n')}`
      : '',

    itemBlocks.length > 0
      ? `🍽️ *ORDER DETAILS*\n${itemBlocks.join('\n\n')}`
      : '',

    [
      '━━━━━━━━━━━━━━━━━━━━',
      ...billLines,
      '',
      `*TOTAL: Rs. ${total}*`,
      '━━━━━━━━━━━━━━━━━━━━',
    ].join('\n'),

    `💳 *PAYMENT*\n${paymentLines.join('\n')}`,

    `📋 *View & Manage Order*\n${adminOrderUrl}`,
  ].filter(Boolean);

  return `https://api.whatsapp.com/send?phone=${waNum}&text=${encodeURIComponent(
    sections.join('\n\n')
  )}`;
};
