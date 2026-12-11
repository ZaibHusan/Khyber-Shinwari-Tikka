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

// Print HTML via a temporary hidden iframe so popup blockers never block printing
const printViaHiddenIframe = (htmlContent) => {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(htmlContent);
  doc.close();

  let hasPrinted = false;
  const triggerPrint = () => {
    if (hasPrinted || !iframe.contentWindow) return;
    hasPrinted = true;
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1500);
  };

  iframe.onload = () => setTimeout(triggerPrint, 120);
  setTimeout(triggerPrint, 300);
};

const BASE_THERMAL_CSS = `
  @page { size: 80mm auto; margin: 3mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 74mm;
    font-family: 'Courier New', Courier, monospace;
    color: #000000;
    background: #FFFFFF;
    font-size: 12px;
    line-height: 1.35;
    padding: 2mm 1mm;
  }
  .center { text-align: center; }
  .bold { font-weight: 700; }
  .dashed { border-top: 1px dashed #000; margin: 7px 0; }
  .solid { border-top: 2px solid #000; margin: 7px 0; }
  .row { display: flex; justify-content: space-between; gap: 8px; }
  .box {
    border: 1.5px solid #000;
    padding: 6px;
    margin-top: 8px;
  }
`;

// 1. Kitchen Order Ticket (KOT) — Supports full order or newly added items slice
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

  const itemsHtml = slipItems
    .map((item) => {
      const variantText = item.variantName ? ` (${escapeHtml(item.variantName)})` : '';
      const spiceText = item.spiceLevel ? `<div>   Spice: <b>${escapeHtml(item.spiceLevel)}</b></div>` : '';
      const extrasText =
        item.extras?.length > 0
          ? `<div>   + ${item.extras.map((ex) => escapeHtml(ex.name)).join(', ')}</div>`
          : '';
      return `
        <div style="margin-bottom: 8px; font-size: 14px;">
          <div class="bold">${item.qty}x ${escapeHtml(item.name)}${variantText}</div>
          <div style="font-size: 12px;">${spiceText}${extrasText}</div>
        </div>
      `;
    })
    .join('');

  const noteHtml = order.customer?.notes
    ? `
      <div class="box">
        <div class="bold" style="font-size: 12px;">KITCHEN NOTE:</div>
        <div style="font-size: 13px; margin-top: 2px;">${escapeHtml(order.customer.notes)}</div>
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
        <div class="center">
          <div class="bold" style="font-size: 14px; letter-spacing: 1px;">${escapeHtml(subtitle || 'KITCHEN SLIP (KOT)')}</div>
          <div class="bold" style="font-size: 24px; margin: 3px 0;">#${escapeHtml(order.orderCode)}</div>
          <div class="bold" style="font-size: 13px; border: 1.5px solid #000; display: inline-block; padding: 2px 8px;">
            ${escapeHtml(typeLabel.toUpperCase())}
          </div>
          <div style="font-size: 11px; margin-top: 4px;">${escapeHtml(formatOrderTime(order.createdAt))}</div>
        </div>
        <div class="solid"></div>
        ${itemsHtml}
        ${noteHtml}
        <div class="dashed"></div>
        <div class="center" style="font-size: 11px;">Khyber Shinwari Tikka · Kitchen Copy</div>
      </body>
    </html>
  `;

  printViaHiddenIframe(html);
};

// 2. Customer / Delivery Bill Receipt — Complete bill + delivery info + Dynamic Payment QR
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
          ? `<div style="font-size: 10.5px;">+ ${item.extras
              .map((ex) => `${escapeHtml(ex.name)} (${ex.price})`)
              .join(', ')}</div>`
          : '';
      return `
        <tr>
          <td style="padding: 4px 0; vertical-align: top;">
            <div class="bold">${escapeHtml(item.name)}</div>
            ${subParts.length ? `<div style="font-size: 10.5px;">${subParts.join(' · ')}</div>` : ''}
            ${extrasLine}
          </td>
          <td style="padding: 4px 4px; text-align: center; vertical-align: top;">${item.qty}</td>
          <td style="padding: 4px 0; text-align: right; vertical-align: top;">${Number(
            item.lineTotal || 0
          ).toLocaleString()}</td>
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
    ? ` (TID: ${order.paymentProof.transactionId})`
    : '';
  const paymentStamp =
    order.paymentMethod === 'cod'
      ? order.paymentStatus === 'paid'
        ? `${isLocalOrPickup ? 'CASH' : 'CASH ON DELIVERY'} · PAID ${totalRsLabel}`
        : order.orderType === 'dine_in' || order.orderChannel === 'local'
          ? `UNPAID · PAY AFTER MEAL: CASH ${totalRsLabel}`
          : order.orderType === 'takeaway'
            ? `UNPAID · PAY CASH AT PICKUP ${totalRsLabel}`
            : `CASH ON DELIVERY — COLLECT ${totalRsLabel}`
      : `${(PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod).toUpperCase()} · ${
          order.paymentStatus === 'paid' ? `PAID${tidLabel}` : `PAY ${totalRsLabel}`
        }`;

  const contactLine = [
    storeInfo.phone ? `Tel: ${escapeHtml(storeInfo.phone)}` : '',
    storeInfo.whatsapp ? `WA: ${escapeHtml(storeInfo.whatsapp)}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  // Print selected QR + manual account details + all active bank/online boxes ONLY for Local Counter bills (never on Website/Delivery orders)
  let paymentQrHtml = '';
  if (order.orderChannel === 'local' && Number(order.totalAmount || 0) > 0) {
    const accounts = Array.isArray(storeInfo.paymentAccounts)
      ? storeInfo.paymentAccounts.filter((a) => a.isActive !== false)
      : [];

    const preferredType =
      order.billQrType || (order.paymentMethod !== 'cod' ? order.paymentMethod : 'easypaisa');

    const matched =
      (order.billQrAccountId &&
        accounts.find((a) => String(a._id) === String(order.billQrAccountId))) ||
      accounts.find((a) => a.type === preferredType && a.qrPayload) ||
      accounts.find((a) => a.type === preferredType) ||
      accounts.find((a) => a.qrPayload) ||
      accounts[0];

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
            width: 148,
            color: { dark: '#000000', light: '#FFFFFF' },
          });
        } catch {
          qrSvg = '';
        }
      }

      const methodTitle = (matched.bankName || PAYMENT_METHOD_LABELS[matched.type] || matched.type).toUpperCase();
      const allAccountBoxes = accounts
        .map((acc) => {
          const accLabel = acc.bankName || PAYMENT_METHOD_LABELS[acc.type] || acc.type;
          const isSelected = String(acc._id || acc.accountNumber) === String(matched._id || matched.accountNumber);
          return `
            <div style="border: 1px solid #000; padding: 4px 5px; margin-top: 4px; text-align: left; font-size: 10px;">
              <div class="bold">${escapeHtml(accLabel)}${isSelected ? ' ★' : ''}</div>
              <div>No: <b>${escapeHtml(acc.accountNumber)}</b></div>
              <div>Name: ${escapeHtml(acc.accountTitle)}</div>
            </div>
          `;
        })
        .join('');

      paymentQrHtml = `
        <div class="box center" style="margin-top: 8px; padding: 7px 6px;">
          <div class="bold" style="font-size: 11px; margin-bottom: 3px;">
            PAY CASH OR ONLINE · RS. ${Number(order.totalAmount || 0).toLocaleString()}
          </div>
          <div style="font-size: 10px; margin-bottom: 4px;">
            Scan ${escapeHtml(methodTitle)} QR or pay via any account below:
          </div>
          ${qrSvg ? `<div style="display: flex; justify-content: center; margin: 5px 0;">${qrSvg}</div>` : ''}
          <div style="border: 1px dashed #000; padding: 4px; margin: 4px 0; font-size: 10.5px;">
            <div class="bold">${escapeHtml(methodTitle)}</div>
            <div><b>${escapeHtml(matched.accountNumber)}</b></div>
            <div>Name: ${escapeHtml(matched.accountTitle)}</div>
          </div>
          ${dynamicInfo?.compatHint ? `<div style="font-size: 9.5px; margin-top: 2px;">${escapeHtml(dynamicInfo.compatHint)}</div>` : ''}
          ${matched.qrNote ? `<div style="font-size: 10px; margin-top: 4px;">${escapeHtml(matched.qrNote)}</div>` : ''}
          ${
            accounts.length > 1
              ? `<div style="margin-top: 6px; border-top: 1px dashed #000; padding-top: 4px;">
                   <div class="bold" style="font-size: 9.5px; text-align: left;">ALL PAYMENT ACCOUNTS:</div>
                   ${allAccountBoxes}
                 </div>`
              : ''
          }
        </div>
      `;
    }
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
        <div class="center">
          <div class="bold" style="font-size: 16px;">KHYBER SHINWARI TIKKA</div>
          <div style="font-size: 11px;">Authentic Charcoal & Karahi · Peshawar</div>
          ${contactLine ? `<div style="font-size: 10.5px; margin-top: 2px;">${contactLine}</div>` : ''}
        </div>
        <div class="solid"></div>

        <div class="row">
          <span class="bold">Order: #${escapeHtml(order.orderCode)}</span>
          <span>${escapeHtml(typeLabel)}</span>
        </div>
        <div style="font-size: 11px;">${escapeHtml(formatOrderTime(order.createdAt))}</div>

        <div class="dashed"></div>
        <div><span class="bold">Customer:</span> ${escapeHtml(order.customer?.name)}</div>
        <div><span class="bold">Phone:</span> ${escapeHtml(formatPhoneDisplay(order.customer?.phone))}</div>
        ${
          order.orderType === 'delivery'
            ? `<div><span class="bold">Area:</span> ${escapeHtml(order.customer?.area || '')}</div>
               <div><span class="bold">Address:</span> ${escapeHtml(order.customer?.address || '')}</div>`
            : ''
        }
        ${
          order.customer?.notes
            ? `<div><span class="bold">Note:</span> ${escapeHtml(order.customer.notes)}</div>`
            : ''
        }

        <div class="dashed"></div>
        <table style="width: 100%; border-collapse: collapse; font-size: 11.5px;">
          <thead>
            <tr style="border-bottom: 1px solid #000;">
              <th style="text-align: left; padding-bottom: 4px;">Item</th>
              <th style="text-align: center; padding-bottom: 4px;">Qty</th>
              <th style="text-align: right; padding-bottom: 4px;">Rs.</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>

        <div class="dashed"></div>
        <div class="row"><span>Subtotal</span><span>Rs. ${Number(order.subtotal || 0).toLocaleString()}</span></div>
        ${
          order.deliveryFee > 0
            ? `<div class="row"><span>Delivery Fee</span><span>Rs. ${Number(order.deliveryFee).toLocaleString()}</span></div>`
            : ''
        }
        ${
          order.discount > 0
            ? `<div class="row"><span>Discount</span><span>- Rs. ${Number(order.discount).toLocaleString()}</span></div>`
            : ''
        }
        <div class="solid"></div>
        <div class="row bold" style="font-size: 15px;">
          <span>GRAND TOTAL</span>
          <span>Rs. ${Number(order.totalAmount || 0).toLocaleString()}</span>
        </div>

        <div class="box center bold" style="font-size: 12.5px;">
          ${escapeHtml(paymentStamp)}
        </div>

        ${paymentQrHtml}

        <div class="center" style="font-size: 11px; margin-top: 10px;">
          Thank you for ordering from Khyber Shinwari Tikka!
        </div>
      </body>
    </html>
  `;

  printViaHiddenIframe(html);
};

// 3. Printable Table QR Stand / Tent Card
export const printTableQrCard = async (tableName, targetUrl) => {
  if (!tableName || !targetUrl) return;
  const svgMarkup = await QRCode.toString(targetUrl, {
    type: 'svg',
    margin: 1,
    width: 210,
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
        <div class="center" style="padding: 8px 4px;">
          <div class="bold" style="font-size: 15px;">KHYBER SHINWARI TIKKA</div>
          <div style="font-size: 11px; margin-bottom: 10px;">Scan to View Menu &amp; Order</div>
          <div class="bold" style="font-size: 20px; border: 2px solid #000; display: inline-block; padding: 4px 14px; margin-bottom: 10px;">
            ${escapeHtml(tableName.toUpperCase())}
          </div>
          <div style="display: flex; justify-content: center; margin: 6px 0;">
            ${svgMarkup}
          </div>
          <div class="dashed"></div>
          <div style="font-size: 10.5px;">Open Phone Camera &amp; Scan QR Code</div>
        </div>
      </body>
    </html>
  `;

  printViaHiddenIframe(html);
};
