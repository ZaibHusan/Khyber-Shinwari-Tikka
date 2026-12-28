import QRCode from 'qrcode';
import {
  formatOrderTime,
  formatPhoneDisplay,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from './orderHelpers';
import { buildDynamicPaymentQr } from './paymentQr';

// Escape user input before injecting into receipt HTML
const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Print HTML via an off-screen iframe with real layout width (fixes 0x0 measurement & page-ratio bugs)
const printViaHiddenIframe = (htmlContent) => {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-9999px';
  iframe.style.top = '0';
  iframe.style.width = '280px';
  iframe.style.height = '600px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  const doc = win.document;
  doc.open();
  doc.write(htmlContent);
  doc.close();

  let hasPrinted = false;
  const cleanup = () => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  };

  const triggerPrint = () => {
    if (hasPrinted || !iframe.contentWindow) return;
    hasPrinted = true;
    win.addEventListener('afterprint', () => setTimeout(cleanup, 300), { once: true });
    win.focus();
    win.print();
    // Fallback cleanup if afterprint doesn't fire
    setTimeout(cleanup, 8000);
  };

  iframe.onload = () => setTimeout(triggerPrint, 100);
  setTimeout(triggerPrint, 320);
};

// Universal POS Thermal CSS — Fits BOTH 58mm (48mm head) & 80mm (72mm head) Black Copper printers
// Uses high-contrast sans-serif strokes instead of thin Courier so 203-DPI thermal heads print dark & compact
const BASE_THERMAL_CSS = `
  @page {
    margin: 0;
  }
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  html, body {
    width: 100%;
    max-width: 72mm;
    height: auto !important;
    background: #FFFFFF;
    color: #000000;
    font-family: 'Segoe UI', Arial, Helvetica, Tahoma, sans-serif;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.24;
  }
  .ticket {
    width: 100%;
    padding: 1.5mm 1.8mm 2.5mm;
  }
  .center { text-align: center; }
  .right { text-align: right; }
  .bold { font-weight: 800; }
  .dashed { border-top: 1px dashed #000; margin: 4px 0; }
  .solid { border-top: 1.5px solid #000; margin: 4px 0; }
  .double { border-top: 3px double #000; margin: 4px 0; }
  .row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 6px;
  }
  .nowrap { white-space: nowrap; }
  .inv-pill {
    display: inline-block;
    background: #000000;
    color: #FFFFFF;
    font-weight: 800;
    padding: 2px 7px;
    border-radius: 2px;
    letter-spacing: 0.4px;
  }
  .outline-pill {
    display: inline-block;
    border: 1.5px solid #000000;
    font-weight: 800;
    padding: 1.5px 7px;
  }
  .box {
    border: 1.5px solid #000000;
    padding: 4px 5px;
    margin-top: 5px;
  }
  table.items-tbl {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  table.items-tbl th {
    font-size: 10px;
    font-weight: 800;
    text-transform: uppercase;
    padding-bottom: 3px;
    border-bottom: 1.5px solid #000;
  }
  table.items-tbl td {
    padding: 3px 0;
    vertical-align: top;
    border-bottom: 1px dotted #777;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }
  table.items-tbl tr:last-child td {
    border-bottom: none;
  }
  .qr-wrap {
    display: flex;
    justify-content: center;
    margin: 4px 0;
  }
  .qr-wrap svg {
    display: block;
    max-width: 100%;
    height: auto;
  }
`;

// 1. Kitchen Order Ticket (KOT) — High-contrast, compact & chef-friendly for 58mm & 80mm printers
export const printKitchenSlip = (order, options = {}) => {
  if (!order) return;

  const { itemsOverride = null, subtitle = '' } = options;
  const slipItems =
    Array.isArray(itemsOverride) && itemsOverride.length > 0
      ? itemsOverride
      : order.items || [];

  const typeLabel =
    order.orderType === 'dine_in' && order.tableNumber
      ? `DINE-IN · ${order.tableNumber}`
      : ORDER_TYPE_LABELS[order.orderType] || 'ORDER';

  const totalQty = slipItems.reduce((sum, it) => sum + Number(it.qty || 0), 0);

  const itemsRows = slipItems
    .map((item) => {
      const variantBadge = item.variantName
        ? ` <span style="font-weight: 800;">[${escapeHtml(item.variantName)}]</span>`
        : '';
      const spiceLine = item.spiceLevel
        ? `<div style="font-size: 10.5px; margin-top: 1px;">▸ Spice: <b>${escapeHtml(item.spiceLevel)}</b></div>`
        : '';
      const extrasLine =
        item.extras?.length > 0
          ? `<div style="font-size: 10.5px; margin-top: 1px;">▸ + ${item.extras
              .map((ex) => escapeHtml(ex.name))
              .join(', ')}</div>`
          : '';

      return `
        <tr>
          <td style="width: 34px; font-size: 14px; font-weight: 900; padding: 4px 4px 4px 0; white-space: nowrap;">
            ${Number(item.qty || 1)}x
          </td>
          <td style="font-size: 12.5px; padding: 4px 0;">
            <div style="font-weight: 800; line-height: 1.2;">${escapeHtml(item.name)}${variantBadge}</div>
            ${spiceLine}
            ${extrasLine}
          </td>
        </tr>
      `;
    })
    .join('');

  const guestLine =
    order.customer?.name &&
    order.customer.name !== 'Walk-In Guest' &&
    order.customer.name !== order.tableNumber
      ? `<div style="font-size: 10.5px; margin-top: 2px;">Guest: <b>${escapeHtml(order.customer.name)}</b></div>`
      : '';

  const noteHtml = order.customer?.notes
    ? `
      <div class="box" style="border-width: 2px;">
        <div class="bold" style="font-size: 10.5px;">CHEF NOTE:</div>
        <div class="bold" style="font-size: 12px; margin-top: 1px;">${escapeHtml(order.customer.notes)}</div>
      </div>
    `
    : '';

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>KOT - ${escapeHtml(order.orderCode)}</title>
        <style>${BASE_THERMAL_CSS}</style>
      </head>
      <body>
        <div class="ticket">
          <div class="center">
            <div class="bold" style="font-size: 9.5px; letter-spacing: 0.3px;">
              RAEES KHAN KHYBER SHINWARI TIKKA
            </div>
            <div class="bold" style="font-size: 10.5px; letter-spacing: 0.8px; margin-top: 1px;">
              ${escapeHtml(subtitle || 'KITCHEN ORDER TICKET')}
            </div>
            <div style="font-size: 20px; font-weight: 900; line-height: 1.15; margin: 2px 0;">
              #${escapeHtml(order.orderCode)}
            </div>
            <div>
              <span class="inv-pill" style="font-size: 11.5px;">
                ${escapeHtml(typeLabel.toUpperCase())}
              </span>
            </div>
            <div style="font-size: 10px; margin-top: 3px;">
              ${escapeHtml(formatOrderTime(order.createdAt))}
            </div>
            ${guestLine}
          </div>

          <div class="solid"></div>

          <table class="items-tbl">
            <thead>
              <tr>
                <th style="width: 34px; text-align: left;">Qty</th>
                <th style="text-align: left;">Dish / Portion</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>

          ${noteHtml}

          <div class="solid"></div>
          <div class="row bold" style="font-size: 11.5px;">
            <span>ITEMS: ${slipItems.length}</span>
            <span>TOTAL QTY: ${totalQty}</span>
          </div>
        </div>
      </body>
    </html>
  `;

  printViaHiddenIframe(html);
};

// 2. Customer / Counter / Delivery Bill — Compact, crisp & proportional on 58mm and 80mm rolls
export const printCustomerBill = async (order, storeInfo = {}) => {
  if (!order) return;

  const typeLabel =
    order.orderType === 'dine_in' && order.tableNumber
      ? `Dine-In (${order.tableNumber})`
      : ORDER_TYPE_LABELS[order.orderType] || 'Delivery';

  const itemsRows = (order.items || [])
    .map((item) => {
      const subParts = [
        item.variantName ? escapeHtml(item.variantName) : '',
        item.spiceLevel ? escapeHtml(item.spiceLevel) : '',
      ].filter(Boolean);
      const extrasLine =
        item.extras?.length > 0
          ? `<div style="font-size: 9.5px;">+ ${item.extras
              .map((ex) => `${escapeHtml(ex.name)} (${ex.price})`)
              .join(', ')}</div>`
          : '';
      return `
        <tr>
          <td style="padding-right: 3px;">
            <div class="bold" style="font-size: 11px; line-height: 1.2;">${escapeHtml(item.name)}</div>
            ${subParts.length ? `<div style="font-size: 9.5px;">${subParts.join(' · ')}</div>` : ''}
            ${extrasLine}
          </td>
          <td style="width: 24px; text-align: center; white-space: nowrap; font-size: 11px;">
            ${item.qty}
          </td>
          <td style="width: 54px; text-align: right; white-space: nowrap; font-weight: 700; font-size: 11px;">
            ${Number(item.lineTotal || 0).toLocaleString()}
          </td>
        </tr>
      `;
    })
    .join('');

  const isLocalOrPickup =
    order.orderChannel === 'local' ||
    order.orderType === 'dine_in' ||
    order.orderType === 'takeaway';
  const totalRsLabel = `Rs. ${Number(order.totalAmount || 0).toLocaleString()}`;
  const tidLabel = order.paymentProof?.transactionId
    ? ` · TID ${order.paymentProof.transactionId}`
    : '';
  const paymentStamp =
    order.paymentMethod === 'cod'
      ? order.paymentStatus === 'paid'
        ? `${isLocalOrPickup ? 'CASH' : 'COD'} · PAID ${totalRsLabel}`
        : order.orderType === 'dine_in' || order.orderChannel === 'local'
          ? `UNPAID · PAY CASH, CARD OR QR (${totalRsLabel})`
          : order.orderType === 'takeaway'
            ? `UNPAID · CASH AT PICKUP (${totalRsLabel})`
            : `COD — COLLECT ${totalRsLabel}`
      : order.paymentMethod === 'card'
        ? `CARD (POS) · ${order.paymentStatus === 'paid' ? `PAID ${totalRsLabel}` : `PAY ${totalRsLabel}`}`
        : `${(PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod).toUpperCase()} · ${
            order.paymentStatus === 'paid' ? `PAID${tidLabel}` : `PAY ${totalRsLabel}`
          }`;

  const contactLine = [
    storeInfo.phone ? `Tel: ${escapeHtml(storeInfo.phone)}` : '',
    storeInfo.whatsapp && storeInfo.whatsapp !== storeInfo.phone
      ? `WA: ${escapeHtml(storeInfo.whatsapp)}`
      : '',
  ]
    .filter(Boolean)
    .join(' | ');

  // Compact customer block (skips empty/placeholder Walk-In lines to save paper)
  const hasRealName =
    order.customer?.name &&
    order.customer.name !== 'Walk-In Guest' &&
    order.customer.name !== order.tableNumber;
  const hasPhone = Boolean(order.customer?.phone);
  const isDelivery = order.orderType === 'delivery';
  const hasNotes = Boolean(order.customer?.notes);

  const customerLines = [
    hasRealName
      ? `<div><span class="bold">Customer:</span> ${escapeHtml(order.customer.name)}</div>`
      : '',
    hasPhone
      ? `<div><span class="bold">Phone:</span> ${escapeHtml(formatPhoneDisplay(order.customer.phone))}</div>`
      : '',
    isDelivery && order.customer?.area
      ? `<div><span class="bold">Area:</span> ${escapeHtml(order.customer.area)}</div>`
      : '',
    isDelivery && order.customer?.address
      ? `<div><span class="bold">Addr:</span> ${escapeHtml(order.customer.address)}</div>`
      : '',
    hasNotes
      ? `<div><span class="bold">Note:</span> ${escapeHtml(order.customer.notes)}</div>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  // Compact Payment QR & Accounts ONLY for Local Counter bills (never on Website/Delivery rider bills)
  let paymentQrHtml = '';
  if (order.orderChannel === 'local' && Number(order.totalAmount || 0) > 0) {
    const accounts = Array.isArray(storeInfo.paymentAccounts)
      ? storeInfo.paymentAccounts.filter((a) => a.isActive !== false)
      : [];
    const qrAccounts = accounts.filter((a) => String(a.qrPayload || '').trim() !== '');

    const preferredType =
      (order.billQrType && order.billQrType !== 'card' ? order.billQrType : '') ||
      (order.paymentMethod !== 'cod' && order.paymentMethod !== 'card'
        ? order.paymentMethod
        : '');

    const matched =
      (order.billQrAccountId &&
        qrAccounts.find((a) => String(a._id) === String(order.billQrAccountId))) ||
      (preferredType && qrAccounts.find((a) => a.type === preferredType)) ||
      qrAccounts[0];

    if (matched) {
      const dynamicInfo = matched.qrPayload
        ? buildDynamicPaymentQr(matched.qrPayload, {
            amount: order.totalAmount,
            billNumber: order.orderCode,
          })
        : null;

      let qrSvg = '';
      if (dynamicInfo?.payload) {
        try {
          qrSvg = await QRCode.toString(dynamicInfo.payload, {
            type: 'svg',
            margin: 1,
            width: 108,
            color: { dark: '#000000', light: '#FFFFFF' },
          });
        } catch {
          qrSvg = '';
        }
      }

      const methodTitle = (
        matched.bankName ||
        PAYMENT_METHOD_LABELS[matched.type] ||
        matched.type
      ).toUpperCase();

      const otherAccountsHtml = accounts
        .filter(
          (acc) =>
            String(acc._id || acc.accountNumber) !==
            String(matched._id || matched.accountNumber)
        )
        .map((acc) => {
          const accLabel = acc.bankName || PAYMENT_METHOD_LABELS[acc.type] || acc.type;
          return `<div style="font-size: 9.5px; margin-top: 1px;"><b>${escapeHtml(accLabel)}:</b> ${escapeHtml(acc.accountNumber)} (${escapeHtml(acc.accountTitle)})</div>`;
        })
        .join('');

      paymentQrHtml = `
        <div class="box center">
          <div class="bold" style="font-size: 10px;">
            SCAN QR TO PAY · ${escapeHtml(methodTitle)}
          </div>
          ${qrSvg ? `<div class="qr-wrap">${qrSvg}</div>` : ''}
          <div style="font-size: 10px;">
            <b>${escapeHtml(matched.accountNumber)}</b> · ${escapeHtml(matched.accountTitle)}
          </div>
          <div style="font-size: 9px; margin-top: 2px;">
            Cash &amp; Card (POS Machine) also accepted at counter
          </div>
          ${matched.qrNote ? `<div style="font-size: 9px; margin-top: 2px;">${escapeHtml(matched.qrNote)}</div>` : ''}
          ${
            otherAccountsHtml
              ? `<div style="border-top: 1px dashed #000; margin-top: 3px; padding-top: 2px; text-align: left;">
                   ${otherAccountsHtml}
                 </div>`
              : ''
          }
        </div>
      `;
    }
  }

  let kpraHtml = '';
  if (order.kpra?.syncStatus === 'synced' && order.kpra?.qrUrl) {
    let kpraQrSvg;
    try {
      kpraQrSvg = await QRCode.toString(order.kpra.qrUrl, {
        type: 'svg',
        margin: 1,
        width: 96,
        color: { dark: '#000000', light: '#FFFFFF' },
      });
    } catch {
      kpraQrSvg = '';
    }
    kpraHtml = `
      <div class="box center">
        <div class="bold" style="font-size: 10px;">KPRA VERIFIED INVOICE</div>
        <div style="font-size: 9.5px;">
          Inv: <b>${escapeHtml(order.kpra.invoiceNo || order.orderCode)}</b> · POS: <b>${escapeHtml(order.kpra.posId)}</b>
        </div>
        ${
          order.kpra.transactionId
            ? `<div style="font-size: 9.5px;">Tx: <b>${escapeHtml(order.kpra.transactionId)}</b></div>`
            : ''
        }
        ${kpraQrSvg ? `<div class="qr-wrap">${kpraQrSvg}</div>` : ''}
        <div style="font-size: 9px;">Verify at kpra.gov.pk</div>
      </div>
    `;
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Bill - ${escapeHtml(order.orderCode)}</title>
        <style>${BASE_THERMAL_CSS}</style>
      </head>
      <body>
        <div class="ticket">
          <div class="center">
            <div class="bold" style="font-size: 12.5px; letter-spacing: 0.2px; line-height: 1.2;">RAEES KHAN KHYBER SHINWARI TIKKA</div>
            <div style="font-size: 9.5px;">Opp. Islamia College, University Rd, Peshawar</div>
            ${contactLine ? `<div style="font-size: 9.5px;">${contactLine}</div>` : ''}
          </div>

          <div class="solid"></div>

          <div class="row" style="font-size: 11px;">
            <span class="bold">#${escapeHtml(order.orderCode)}</span>
            <span class="outline-pill" style="font-size: 9.5px;">${escapeHtml(typeLabel.toUpperCase())}</span>
          </div>
          <div style="font-size: 9.5px; margin-top: 1px;">${escapeHtml(formatOrderTime(order.createdAt))}</div>

          ${
            customerLines
              ? `<div class="dashed"></div><div style="font-size: 10.5px;">${customerLines}</div>`
              : ''
          }

          <div class="dashed"></div>
          <table class="items-tbl">
            <thead>
              <tr>
                <th style="text-align: left;">Item</th>
                <th style="width: 24px; text-align: center;">Qty</th>
                <th style="width: 54px; text-align: right;">Rs.</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>

          <div class="dashed"></div>
          <div class="row" style="font-size: 10.5px;">
            <span>Subtotal</span>
            <span class="nowrap">Rs. ${Number(order.subtotal || 0).toLocaleString()}</span>
          </div>
          ${
            order.taxAmount > 0
              ? `<div class="row" style="font-size: 10.5px;">
                   <span>${order.taxMode === 'inclusive' ? `Incl. KPRA Tax (${order.taxRate}%)` : `KPRA Tax (${order.taxRate}%)`}</span>
                   <span class="nowrap">Rs. ${Number(order.taxAmount).toLocaleString()}</span>
                 </div>`
              : ''
          }
          ${
            order.deliveryFee > 0
              ? `<div class="row" style="font-size: 10.5px;">
                   <span>Delivery Fee</span>
                   <span class="nowrap">Rs. ${Number(order.deliveryFee).toLocaleString()}</span>
                 </div>`
              : ''
          }
          ${
            order.discount > 0
              ? `<div class="row" style="font-size: 10.5px;">
                   <span>Discount</span>
                   <span class="nowrap">- Rs. ${Number(order.discount).toLocaleString()}</span>
                 </div>`
              : ''
          }

          <div class="double"></div>
          <div class="row bold" style="font-size: 13.5px;">
            <span>TOTAL</span>
            <span class="nowrap">Rs. ${Number(order.totalAmount || 0).toLocaleString()}</span>
          </div>

          <div class="box center bold" style="font-size: 10.5px;">
            ${escapeHtml(paymentStamp)}
          </div>

          ${kpraHtml}
          ${paymentQrHtml}

          <div class="center" style="font-size: 9.5px; margin-top: 6px;">
            Shukriya! Visit shinwaritikka.com
          </div>
        </div>
      </body>
    </html>
  `;

  printViaHiddenIframe(html);
};

// 3. Printable Table QR Stand / Tent Card — Sized safely for both 58mm & 80mm thermal rolls
export const printTableQrCard = async (tableName, targetUrl) => {
  if (!tableName || !targetUrl) return;
  const svgMarkup = await QRCode.toString(targetUrl, {
    type: 'svg',
    margin: 1,
    width: 148,
    color: { dark: '#000000', light: '#FFFFFF' },
  });

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Table QR - ${escapeHtml(tableName)}</title>
        <style>${BASE_THERMAL_CSS}</style>
      </head>
      <body>
        <div class="ticket center" style="padding-top: 3mm; padding-bottom: 3mm;">
          <div class="bold" style="font-size: 12px; line-height: 1.2;">RAEES KHAN KHYBER SHINWARI TIKKA</div>
          <div style="font-size: 10px; margin: 2px 0 6px;">Scan to View Menu &amp; Order</div>
          <div>
            <span class="inv-pill" style="font-size: 15px; padding: 3px 12px;">
              ${escapeHtml(tableName.toUpperCase())}
            </span>
          </div>
          <div class="qr-wrap" style="margin: 6px 0;">
            ${svgMarkup}
          </div>
          <div class="dashed"></div>
          <div style="font-size: 9.5px;">Open Phone Camera &amp; Scan QR</div>
        </div>
      </body>
    </html>
  `;

  printViaHiddenIframe(html);
};
