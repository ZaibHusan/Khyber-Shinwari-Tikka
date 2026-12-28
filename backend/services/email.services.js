import { deliverMail, isMailerConfigured } from '../config/mailer.js';

const BRAND = 'Raees Khan Khyber Shinwari Tikka';
const ORDER_TYPES = {
  delivery: 'Delivery',
  takeaway: 'Takeaway',
  dine_in: 'Dine-In',
};
const PAYMENT_LABELS = {
  cod: 'Cash on Delivery',
  card: 'Card',
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank Transfer',
};
const ESC_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function esc(val) {
  return String(val ?? '').replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
}

function pkr(amount) {
  return `Rs. ${Number(amount || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
}

function safeUrl(val) {
  try {
    const parsed = new URL(String(val || ''));
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
}

function adminOrdersLink() {
  const base = String(process.env.ADMIN_URL || 'https://admin.shinwaritikka.com')
    .trim()
    .replace(/\/$/, '');
  return `${base}/orders`;
}

export function buildNewOrderEmail(order) {
  const c = order.customer || {};
  const typeLabel = ORDER_TYPES[order.orderType] || 'Order';
  const title = `New Order #${order.orderCode} · ${typeLabel}`;
  const subject = `${BRAND} · ${title} · ${pkr(order.totalAmount)}`;
  const timeStr = new Date(order.createdAt || Date.now()).toLocaleString('en-PK', {
    timeZone: 'Asia/Karachi',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const adminLink = adminOrdersLink();

  const telDigits = String(c.phone || '').replace(/[^0-9+]/g, '');
  const customerRows = [
    ['Table', order.tableNumber],
    ['Customer', c.name],
    ['Phone', c.phone, telDigits ? `tel:${telDigits}` : ''],
    ['Status', c.phone ? (order.isNewCustomer ? 'New Customer' : 'Returning Customer') : ''],
    ['Area', c.area],
    ['Address', c.address],
    ['Note', c.notes],
  ].filter(([, v]) => v);

  const itemRows = (order.items || []).map((item) => {
    const extras = Array.isArray(item.extras)
      ? item.extras.map((ex) => (typeof ex === 'string' ? ex : ex?.name)).filter(Boolean)
      : [];
    const opts = [
      item.variantName,
      item.spiceLevel ? `Spice: ${item.spiceLevel}` : '',
      extras.length ? `Extras: ${extras.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return [`${item.qty} × ${item.name}${opts ? ` (${opts})` : ''}`, pkr(item.lineTotal)];
  });

  const totals = [['Subtotal', pkr(order.subtotal)]];
  if (order.orderType === 'delivery' || Number(order.deliveryFee || 0) > 0) {
    totals.push(['Delivery Fee', pkr(order.deliveryFee ?? 0)]);
  }
  if (Number(order.discount || 0) > 0) {
    totals.push(['Discount', `−${pkr(order.discount)}`]);
  }
  if (Number(order.taxAmount || 0) > 0) {
    const taxLabel =
      order.taxMode === 'inclusive'
        ? `KPRA Tax (${order.taxRate || 0}% incl.)`
        : `KPRA Tax (${order.taxRate || 0}%)`;
    totals.push([taxLabel, pkr(order.taxAmount)]);
  }
  totals.push(['Total Bill', pkr(order.totalAmount)]);

  const proof = safeUrl(order.paymentProof?.url);
  const payMethod =
    order.paymentMethod === 'cod' && order.orderType !== 'delivery'
      ? 'Cash at Counter'
      : PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod || 'N/A';

  const payRows = [
    ['Payment', payMethod],
    ['Payment Status', String(order.paymentStatus || '').replaceAll('_', ' ')],
    ['Transaction ID', order.paymentProof?.transactionId],
    ['Screenshot', proof ? 'View Payment Screenshot' : '', proof],
  ].filter(([, v]) => v);

  const toText = (rows) =>
    rows.map(([k, v, url]) => `${k}: ${url && /^https?:/i.test(url) ? url : v}`).join('\n');

  const text = [
    BRAND,
    title,
    `${timeStr} (PKT)`,
    '',
    toText(customerRows),
    '',
    'Order Items:',
    ...itemRows.map(([name, price]) => `- ${name} — ${price}`),
    '',
    toText(totals),
    '',
    toText(payRows),
    '',
    `Open Order in Admin: ${adminLink}`,
  ].join('\n');

  const renderInfoRows = (rows) =>
    rows
      .map(([k, v, url]) => {
        const valHtml = url
          ? `<a href="${esc(url)}" style="color:#c83d2d;text-decoration:none;font-weight:700">${esc(v)}</a>`
          : esc(v);
        return `<tr>
          <td style="padding:3px 12px 3px 0;color:#6b645e;font-size:13px;white-space:nowrap;vertical-align:top">${esc(k)}</td>
          <td style="padding:3px 0;color:#252321;font-size:13px;font-weight:600">${valHtml}</td>
        </tr>`;
      })
      .join('');

  const itemsHtml = itemRows
    .map(
      ([label, amt]) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe3;font-size:14px;color:#252321">${esc(label)}</td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #f0ebe3;font-size:14px;font-weight:600;color:#252321;white-space:nowrap">${esc(amt)}</td>
      </tr>`
    )
    .join('');

  const totalsHtml = totals
    .map(([label, amt], idx) => {
      const isLast = idx === totals.length - 1;
      const st = isLast
        ? 'padding:10px 0 0;border-top:2px solid #252321;font-size:16px;font-weight:800;color:#c83d2d;'
        : 'padding:4px 0;font-size:13px;color:#5c554e;';
      return `<tr><td style="${st}">${esc(label)}</td><td align="right" style="${st}white-space:nowrap">${esc(amt)}</td></tr>`;
    })
    .join('');

  const html = `
  <div style="background:#faf6f0;padding:20px 12px;font-family:Arial,Helvetica,sans-serif">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e6dfd6;border-radius:14px;overflow:hidden">
      <div style="background:#1d1a17;color:#ffffff;padding:16px 20px">
        <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#f5c28c">${BRAND}</div>
        <h2 style="margin:4px 0 2px;font-size:20px;color:#ffffff">${esc(title)}</h2>
        <div style="font-size:12px;color:#d6cfc7">${esc(timeStr)} (Pakistan Time)</div>
      </div>
      <div style="padding:18px 20px">
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px">${renderInfoRows(customerRows)}</table>
        <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6dfd6;margin:12px 0">
          <tr>
            <th align="left" style="padding:10px 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:0.6px;color:#6b645e">Items</th>
            <th align="right" style="padding:10px 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:0.6px;color:#6b645e">Amount</th>
          </tr>
          ${itemsHtml}
        </table>
        <table width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 16px">${totalsHtml}</table>
        <div style="background:#faf8f5;border:1px solid #ebe3d8;border-radius:10px;padding:10px 12px;margin-bottom:18px">
          <table width="100%" cellpadding="0" cellspacing="0">${renderInfoRows(payRows)}</table>
        </div>
        <a href="${esc(adminLink)}" style="display:inline-block;background:#c83d2d;color:#ffffff;padding:11px 20px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:700">
          View Order in Admin
        </a>
      </div>
    </div>
  </div>`;

  return { subject, text, html };
}

export async function sendOrderAlertEmail(order, settings) {
  if (!settings?.emailNotifyEnabled) {
    return { skipped: true, reason: 'Order emails are turned OFF.' };
  }
  const to = String(settings?.emailNotifyTo || '').trim();
  if (!to) {
    return { skipped: true, reason: 'No receiver email configured.' };
  }
  if (!isMailerConfigured()) {
    return { skipped: true, reason: 'Server SMTP credentials missing.' };
  }
  const payload = buildNewOrderEmail(order);
  return deliverMail({ to, ...payload });
}

export async function sendTestOrderEmail(recipientEmail) {
  const to = String(recipientEmail || '').trim();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    const err = new Error('Please enter a valid receiver email address first.');
    err.statusCode = 400;
    throw err;
  }

  await deliverMail({
    to,
    subject: `${BRAND} · Test Email Working`,
    text: `Assalam-o-Alaikum!\n\nYour receiver email (${to}) is ready for ${BRAND} order alerts.\n\nAdmin Orders: ${adminOrdersLink()}`,
    html: `<div style="background:#faf6f0;padding:18px;font-family:Arial,Helvetica,sans-serif">
      <div style="max-width:500px;margin:0 auto;background:#ffffff;padding:20px;border:1px solid #e6dfd6;border-radius:14px">
        <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#c83d2d">${BRAND}</div>
        <h3 style="margin:6px 0 8px;color:#252321">Email Alerts Connected</h3>
        <p style="margin:0 0 14px;color:#5c554e;font-size:14px;line-height:1.5">
          Assalam-o-Alaikum! Your receiver email <b>${esc(to)}</b> is working properly. New website orders will arrive here.
        </p>
        <a href="${esc(adminOrdersLink())}" style="display:inline-block;background:#252321;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:700">Open Admin Orders</a>
      </div>
    </div>`,
  });

  return { ok: true, to };
}
