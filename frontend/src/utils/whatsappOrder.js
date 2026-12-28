const PAYMENT_LABELS = {
  cod: 'Cash on Delivery',
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank Transfer',
};

const ORDER_HEADINGS = {
  delivery: 'NEW DELIVERY ORDER',
  takeaway: 'NEW PICK-UP ORDER',
  dine_in: 'NEW DINE-IN ORDER',
};

export function normalizeWhatsappNumber(raw = '') {
  const digits = String(raw || '03339585884').replace(/\D/g, '');
  if (!digits) return '923339585884';
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  if (digits.startsWith('92')) return digits;
  return `92${digits}`;
}

function formatShortTime(dateVal) {
  try {
    const d = dateVal ? new Date(dateVal) : new Date();
    return d.toLocaleString('en-PK', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

export function buildCustomerWhatsappOrderUrl(order, restaurantWhatsapp = '') {
  const waNum = normalizeWhatsappNumber(restaurantWhatsapp);
  const heading = ORDER_HEADINGS[order?.orderType] || 'NEW DELIVERY ORDER';
  const payLabel =
    PAYMENT_LABELS[order?.paymentMethod] || order?.paymentMethod || 'Cash on Delivery';
  const timeStr = formatShortTime(order?.createdAt);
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
    const lineTotal = Number(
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
    return `${it.qty} × ${it.name}${variant}${extras ? ` [${extras}]` : ''}\nRs. ${lineTotal}`;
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

  const paymentLines = [`Method: ${payLabel}`];
  if (order?.paymentMethod === 'cod') {
    paymentLines.push('Status: 🔴 Unpaid');
    paymentLines.push(`*Cash to collect: Rs. ${total}*`);
  } else {
    const proofUrl = order?.paymentProof?.url || '';
    const tid = order?.paymentProof?.transactionId || '';
    paymentLines.push(
      order?.paymentStatus === 'paid'
        ? 'Status: 🟢 Paid'
        : 'Status: 🟠 Verification Pending'
    );
    if (tid) paymentLines.push(`TID: ${tid}`);
    if (proofUrl) {
      paymentLines.push(`Proof: ${proofUrl}`);
    } else if (order?.paymentStatus !== 'paid') {
      paymentLines.push('Proof: Sending screenshot below');
    }
  }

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
      `*Customer:* ${customerTypeLine}`,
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
}

export function buildCustomerOrderInquiryUrl(order, restaurantWhatsapp = '') {
  const waNum = normalizeWhatsappNumber(restaurantWhatsapp);
  const code = order?.orderCode || '';
  const statusMap = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    preparing: 'Preparing',
    out_for_delivery: 'On The Way',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };
  const statusLabel = statusMap[order?.status] || order?.status || 'Processing';
  const total = Number(order?.totalAmount || 0).toLocaleString();

  const lines = [
    'Assalam-o-Alaikum *Raees Khan Khyber Shinwari Tikka*!',
    '',
    `*Order:* #${code}`,
    `*Status:* ${statusLabel}`,
    `*Total:* Rs. ${total}`,
    '',
    `About Order #${code}, I want to check the current status / update. Please help.`,
  ];

  return `https://api.whatsapp.com/send?phone=${waNum}&text=${encodeURIComponent(
    lines.join('\n')
  )}`;
}
