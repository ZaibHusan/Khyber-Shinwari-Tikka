import QRCode from 'qrcode';

const ASCII_PRINTABLE_RE = /^[\x20-\x7E]+$/;
const TWO_DIGIT_RE = /^\d{2}$/;

const computeCrc16Ccitt = (text) => {
  const bytes = new TextEncoder().encode(String(text || ''));
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

const parseTlvTags = (raw) => {
  if (typeof raw !== 'string' || raw.length < 4) return null;
  const tags = [];
  let idx = 0;

  while (idx < raw.length) {
    if (idx + 4 > raw.length) return null;
    const tag = raw.slice(idx, idx + 2);
    const lenStr = raw.slice(idx + 2, idx + 4);
    if (!TWO_DIGIT_RE.test(tag) || !TWO_DIGIT_RE.test(lenStr)) return null;

    const len = parseInt(lenStr, 10);
    const valStart = idx + 4;
    const valEnd = valStart + len;
    if (valEnd > raw.length) return null;

    tags.push({ tag, val: raw.slice(valStart, valEnd) });
    idx = valEnd;
  }

  return tags;
};

const serializeTlvTags = (tags) =>
  tags
    .map(({ tag, val }) => `${tag}${String(val.length).padStart(2, '0')}${val}`)
    .join('');

const buildFutureEasypaisaExpiry = (daysAhead = 7) => {
  const future = new Date(Date.now() + daysAhead * 86400000);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .formatToParts(future)
    .reduce((acc, p) => {
      acc[p.type] = p.value;
      return acc;
    }, {});

  const hh = parts.hour === '24' ? '00' : parts.hour;
  return `${parts.day}${parts.month}${parts.year}${hh}${parts.minute}`;
};

const inspectPaymentQr = (rawQr) => {
  const trimmed = String(rawQr || '').trim();
  if (!trimmed || trimmed.length > 600 || !ASCII_PRINTABLE_RE.test(trimmed)) {
    return { valid: false };
  }
  const tags = parseTlvTags(trimmed);
  if (!tags || tags.length < 3) return { valid: false };

  const version = tags.find((t) => t.tag === '00')?.val;
  const lastTag = tags[tags.length - 1];

  if (version === '01') {
    if (lastTag.tag !== '63' || lastTag.val.length !== 4) return { valid: false };
    if (computeCrc16Ccitt(trimmed.slice(0, -4)) !== lastTag.val.toUpperCase()) {
      return { valid: false };
    }
    return {
      valid: true,
      format: 'emvco_raast',
      compatHint: 'Scan inside Easypaisa, JazzCash, or any Bank App',
    };
  }

  if (version === '02') {
    if (lastTag.tag !== '10' || lastTag.val.length !== 4) return { valid: false };
    if (computeCrc16Ccitt(trimmed.slice(0, -4)) !== lastTag.val.toUpperCase()) {
      return { valid: false };
    }
    const iban = tags.find((t) => t.tag === '04')?.val || '';
    if (iban.length < 10) return { valid: false };
    return {
      valid: true,
      format: 'easypaisa_p2p',
      compatHint: 'Scan inside Easypaisa App → Scan QR',
    };
  }

  return { valid: false };
};

const upsertEmvcoTag54 = (tags, amtStr, billNumber) => {
  const out = [];
  let placedAmount = false;
  const hasExisting62 = tags.some((t) => t.tag === '62');
  const cleanBill = String(billNumber || '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, 25);

  for (const t of tags) {
    if (t.tag === '01') {
      out.push({ tag: '01', val: amtStr ? '12' : '11' });
    } else if (t.tag === '54') {
      if (amtStr) out.push({ tag: '54', val: amtStr });
      placedAmount = true;
    } else {
      if (!placedAmount && amtStr && Number(t.tag) > 54) {
        out.push({ tag: '54', val: amtStr });
        placedAmount = true;
      }
      out.push(t);
    }
  }

  if (amtStr && !placedAmount) out.push({ tag: '54', val: amtStr });

  if (cleanBill && !hasExisting62) {
    const billTag = {
      tag: '62',
      val: serializeTlvTags([{ tag: '01', val: cleanBill }]),
    };
    const idx63Plus = out.findIndex((t) => Number(t.tag) > 62);
    if (idx63Plus === -1) out.push(billTag);
    else out.splice(idx63Plus, 0, billTag);
  }

  return serializeTlvTags(out) + '6304';
};

const upsertEasypaisaTag05 = (tags, intAmtStr) => {
  const out = [];
  let placedAmount = false;
  let placedExpiry = false;
  const expiry = buildFutureEasypaisaExpiry(7);

  for (const t of tags) {
    if (t.tag === '01') {
      out.push({ tag: '01', val: '12' });
    } else if (t.tag === '05') {
      if (intAmtStr) out.push({ tag: '05', val: intAmtStr });
      placedAmount = true;
    } else if (t.tag === '07') {
      out.push({ tag: '07', val: expiry });
      placedExpiry = true;
    } else {
      if (!placedAmount && intAmtStr && Number(t.tag) > 5) {
        out.push({ tag: '05', val: intAmtStr });
        placedAmount = true;
      }
      out.push(t);
    }
  }

  if (intAmtStr && !placedAmount) out.push({ tag: '05', val: intAmtStr });
  if (!placedExpiry) out.push({ tag: '07', val: expiry });
  return serializeTlvTags(out) + '1004';
};

export const buildDynamicPaymentQr = (
  baseQr,
  { amount = 0, billNumber = '' } = {}
) => {
  const clean = String(baseQr || '').trim();
  const info = inspectPaymentQr(clean);
  if (!info.valid) {
    return { payload: clean, mode: 'static', isDynamic: false, compatHint: '' };
  }

  const num = Number(amount || 0);
  const positive = Number.isFinite(num) && num > 0;
  const tags = parseTlvTags(clean);

  if (info.format === 'emvco_raast') {
    const amtStr = positive ? num.toFixed(2) : '';
    const body = upsertEmvcoTag54(
      tags.filter((t) => t.tag !== '63'),
      amtStr,
      billNumber
    );
    return {
      payload: `${body}${computeCrc16Ccitt(body)}`,
      mode: positive ? 'dynamic' : 'static',
      isDynamic: positive,
      amount: positive ? num : 0,
      compatHint: info.compatHint,
    };
  }

  const intAmt = positive ? Math.max(1, Math.round(num)) : 0;
  const body = upsertEasypaisaTag05(
    tags.filter((t) => t.tag !== '10'),
    intAmt > 0 ? String(intAmt) : ''
  );
  return {
    payload: `${body}${computeCrc16Ccitt(body)}`,
    mode: intAmt > 0 ? 'dynamic' : 'static',
    isDynamic: intAmt > 0,
    amount: intAmt,
    compatHint: info.compatHint,
  };
};

export const generateQrDataUrl = (text, width = 220) =>
  QRCode.toDataURL(String(text || ''), {
    margin: 2,
    width,
    errorCorrectionLevel: 'M',
    color: { dark: '#1D1A17', light: '#FFFFFF' },
  });

export const createBrandedPaymentQrPng = async ({
  qrPayloadText,
  storeName = 'Raees Khan Khyber Shinwari Tikka',
  bankLabel = 'Online Payment',
  accountTitle = '',
  accountNumber = '',
  amount = 0,
  orderCode = '',
  compatHint = '',
}) => {
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, String(qrPayloadText || ''), {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#1D1A17', light: '#FFFFFF' },
  });

  const width = 520;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return qrCanvas.toDataURL('image/png');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#1D1A17';
  ctx.fillRect(0, 0, width, 114);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(storeName.toUpperCase(), width / 2, 44, width - 44);

  ctx.fillStyle = '#FCA5A5';
  ctx.font = '700 14.5px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Scan & Pay via ${bankLabel}${orderCode ? ` · #${orderCode}` : ''}`,
    width / 2,
    72,
    width - 44
  );

  if (compatHint) {
    ctx.fillStyle = '#D4D4D8';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(compatHint, width / 2, 96, width - 44);
  }

  ctx.strokeStyle = '#E4DCD2';
  ctx.lineWidth = 2;
  ctx.strokeRect(96, 136, 328, 328);
  ctx.drawImage(qrCanvas, 100, 140, 320, 320);

  let y = 508;
  if (Number(amount) > 0) {
    ctx.fillStyle = '#15803D';
    ctx.font = '800 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Rs. ${Number(amount).toLocaleString()}`, width / 2, y);
    y += 34;
  }

  if (accountTitle) {
    ctx.fillStyle = '#1D1A17';
    ctx.font = '800 17px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(accountTitle).toUpperCase(), width / 2, y, width - 44);
    y += 24;
  }

  if (accountNumber) {
    ctx.fillStyle = '#52525B';
    ctx.font = '700 14.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(accountNumber), width / 2, y, width - 44);
  }

  return canvas.toDataURL('image/png');
};
