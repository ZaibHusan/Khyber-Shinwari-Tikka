import QRCode from 'qrcode';
import jsQR from 'jsqr';

const ASCII_PRINTABLE_RE = /^[\x20-\x7E]+$/;
const TWO_DIGIT_RE = /^\d{2}$/;
export const EASYPAISA_IBAN_RE = /^PK\d{2}TMFB\d{16}$/i;

/**
 * Compute uppercase 4-hex CRC-16/CCITT-FALSE checksum (poly 0x1021, init 0xFFFF).
 */
export const computeCrc16Ccitt = (text) => {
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

/**
 * Strictly parse sequential Tag(2)-Length(2)-Value TLV blocks; returns null if malformed.
 */
export const parseTlvTags = (raw) => {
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

/**
 * Serialize [{ tag, val }] pairs back into a TLV string.
 */
export const serializeTlvTags = (tags) =>
  tags
    .map(({ tag, val }) => `${tag}${String(val.length).padStart(2, '0')}${val}`)
    .join('');

/**
 * Format a date `daysAhead` days in Asia/Karachi timezone as DDMMYYYYHHMM for Tag 07.
 */
export const buildFutureEasypaisaExpiry = (daysAhead = 7) => {
  const future = new Date(Date.now() + daysAhead * 86400_000);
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
    .reduce((acc, p) => ({ ...acc, [p.type]: p.value }), {});

  const hh = parts.hour === '24' ? '00' : parts.hour;
  return `${parts.day}${parts.month}${parts.year}${hh}${parts.minute}`;
};

/**
 * Parse and CRC-verify a raw EMVCo/Raast (000201...) or Easypaisa P2P (000202...) string.
 */
export const inspectPaymentQr = (rawQr) => {
  const trimmed = String(rawQr || '').trim();
  if (!trimmed) {
    return { valid: false, empty: true, error: '' };
  }
  if (trimmed.length > 600 || !ASCII_PRINTABLE_RE.test(trimmed)) {
    return { valid: false, error: 'QR text contains invalid characters or exceeds 600 chars.' };
  }

  const tags = parseTlvTags(trimmed);
  if (!tags || tags.length < 3) {
    return { valid: false, error: 'This QR code is not a valid Easypaisa or Raast payment QR.' };
  }

  const version = tags.find((t) => t.tag === '00')?.val;
  const lastTag = tags[tags.length - 1];

  if (version === '01') {
    if (lastTag.tag !== '63' || lastTag.val.length !== 4) {
      return { valid: false, error: 'Invalid EMVCo / Raast QR (missing CRC tag 63).' };
    }
    if (computeCrc16Ccitt(trimmed.slice(0, -4)) !== lastTag.val.toUpperCase()) {
      return { valid: false, error: 'EMVCo / Raast QR checksum (CRC-16) failed.' };
    }

    const sub62 = parseTlvTags(tags.find((t) => t.tag === '62')?.val || '') || [];
    const merchantTagVal =
      tags.find((t) => Number(t.tag) >= 26 && Number(t.tag) <= 51)?.val || '';
    const merchantSub = parseTlvTags(merchantTagVal) || [];
    const ibanMatch = merchantSub.find((s) => /^PK\d{2}[A-Z0-9]{10,20}$/i.test(s.val))?.val || '';

    return {
      valid: true,
      format: 'emvco_raast',
      formatLabel: 'Raast / Merchant QR (All Banks & Wallets)',
      compatHint: 'Scan inside Easypaisa, JazzCash, or any Bank App',
      merchantName: tags.find((t) => t.tag === '59')?.val || '',
      city: tags.find((t) => t.tag === '60')?.val || '',
      tillId: sub62.find((s) => s.tag === '07')?.val || '',
      iban: ibanMatch,
    };
  }

  if (version === '02') {
    if (lastTag.tag !== '10' || lastTag.val.length !== 4) {
      return { valid: false, error: 'Invalid Easypaisa QR (missing CRC tag 10).' };
    }
    if (computeCrc16Ccitt(trimmed.slice(0, -4)) !== lastTag.val.toUpperCase()) {
      return { valid: false, error: 'Easypaisa QR checksum (CRC-16) failed.' };
    }
    const iban = tags.find((t) => t.tag === '04')?.val || '';
    if (iban.length < 10) {
      return { valid: false, error: 'Easypaisa QR is missing a valid IBAN (Tag 04).' };
    }
    return {
      valid: true,
      format: 'easypaisa_p2p',
      formatLabel: 'Easypaisa Personal QR (Easypaisa App)',
      compatHint: 'Scan inside Easypaisa App → Scan QR',
      iban,
      expiryRaw: tags.find((t) => t.tag === '07')?.val || '',
    };
  }

  return {
    valid: false,
    error: 'Unsupported QR format. Use an Easypaisa or Raast payment QR.',
  };
};

/**
 * Construct a valid Easypaisa Digital Bank Personal QR payload from a 24-char PK..TMFB IBAN.
 */
export const buildEasypaisaP2pQrFromIban = (rawIban) => {
  const clean = String(rawIban || '').replace(/\s+/g, '').toUpperCase();
  if (!EASYPAISA_IBAN_RE.test(clean)) {
    return {
      payload: null,
      error: 'Enter a valid 24-character Easypaisa IBAN (e.g. PK35TMFB0000000090590141).',
    };
  }

  const expiry = buildFutureEasypaisaExpiry(7);
  const body =
    serializeTlvTags([
      { tag: '00', val: '02' },
      { tag: '01', val: '12' },
      { tag: '02', val: '00' },
      { tag: '04', val: clean },
      { tag: '05', val: '10' },
      { tag: '07', val: expiry },
    ]) + '1004';

  return { payload: `${body}${computeCrc16Ccitt(body)}`, error: '' };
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

  // Only inject Bill Number (62.01) when QR doesn't already carry proprietary Till/Ref subtags
  if (cleanBill && !hasExisting62) {
    const billTag = { tag: '62', val: serializeTlvTags([{ tag: '01', val: cleanBill }]) };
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

/**
 * Generate a fresh amount-locked payment QR payload from an account's stored qrPayload.
 */
export const buildDynamicPaymentQr = (baseQr, { amount = 0, billNumber = '' } = {}) => {
  const info = inspectPaymentQr(baseQr);
  if (!info.valid) return null;

  const num = Number(amount || 0);
  const positive = Number.isFinite(num) && num > 0;
  const tags = parseTlvTags(String(baseQr).trim());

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
      amount: positive ? num : 0,
      ...info,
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
    amount: intAmt,
    ...info,
  };
};

/**
 * Decode a QR code from an uploaded image File purely in-browser across multiple crops/scales.
 */
export const decodeQrFromImageFile = (file) =>
  new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Please choose a QR image file.'));
      return;
    }

    const imgUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        const tryRegion = (sx, sy, sw, sh, maxSide = 1000) => {
          const scale = Math.min(1, maxSide / Math.max(sw, sh));
          const dw = Math.max(1, Math.round(sw * scale));
          const dh = Math.max(1, Math.round(sh * scale));
          canvas.width = dw;
          canvas.height = dh;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, dw, dh);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
          const imageData = ctx.getImageData(0, 0, dw, dh);
          return jsQR(imageData.data, dw, dh, { inversionAttempts: 'attemptBoth' });
        };

        // 1. Full image, 2. Center poster band (stands/banners), 3. Smaller native pass
        const passes = [
          tryRegion(0, 0, w, h, 1100),
          tryRegion(Math.floor(w * 0.12), Math.floor(h * 0.18), Math.floor(w * 0.76), Math.floor(h * 0.52), 900),
          tryRegion(0, 0, w, h, 640),
        ];

        const hit = passes.find((p) => p && p.data);
        if (!hit?.data) {
          reject(new Error('Could not find a readable QR code in this image. Try cropping closer to the QR square.'));
          return;
        }
        resolve(hit.data.trim());
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(imgUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(imgUrl);
      reject(new Error('Could not read the selected image file.'));
    };

    img.src = imgUrl;
  });

const wrapCanvasLines = (ctx, text, maxWidth) => {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
};

/**
 * Render a branded high-resolution downloadable Payment QR Card PNG with personal info & note.
 */
export const createPaymentPosterDataUrl = async ({
  qrPayloadText,
  storeName = 'Raees Khan Khyber Shinwari Tikka',
  bankLabel = 'Easypaisa',
  accountTitle = '',
  accountNumber = '',
  amount = 0,
  note = '',
  compatHint = '',
}) => {
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, qrPayloadText, {
    width: 340,
    margin: 2,
    color: { dark: '#141414', light: '#FFFFFF' },
  });

  const width = 520;
  const canvas = document.createElement('canvas');
  const probeCtx = canvas.getContext('2d');
  probeCtx.font = '600 16px system-ui, -apple-system, sans-serif';
  const noteLines = note ? wrapCanvasLines(probeCtx, note, width - 96) : [];
  const height = 650 + (noteLines.length > 0 ? 36 + noteLines.length * 22 : 0);

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Card background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Brand top banner
  ctx.fillStyle = '#1D1A17';
  ctx.fillRect(0, 0, width, 118);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(storeName.toUpperCase(), width / 2, 46, width - 48);

  ctx.fillStyle = '#FCA5A5';
  ctx.font = '700 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Scan & Pay via ${bankLabel}`, width / 2, 76);

  if (compatHint) {
    ctx.fillStyle = '#D4D4D8';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(compatHint, width / 2, 100);
  }

  // QR Frame
  ctx.strokeStyle = '#E4DCD2';
  ctx.lineWidth = 2;
  ctx.strokeRect(86, 140, 348, 348);
  ctx.drawImage(qrCanvas, 90, 144, 340, 340);

  // Amount Badge
  let y = 532;
  if (Number(amount) > 0) {
    ctx.fillStyle = '#16A34A';
    ctx.font = '800 32px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Rs. ${Number(amount).toLocaleString()}`, width / 2, y);
    y += 38;
  }

  // Account Title & Number
  if (accountTitle) {
    ctx.fillStyle = '#141414';
    ctx.font = '800 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(accountTitle.toUpperCase(), width / 2, y);
    y += 26;
  }
  if (accountNumber) {
    ctx.fillStyle = '#52525B';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(accountNumber, width / 2, y);
    y += 32;
  }

  // Custom Note Box
  if (noteLines.length > 0) {
    const boxY = y - 6;
    const boxH = 26 + noteLines.length * 22;
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(36, boxY, width - 72, boxH);
    ctx.strokeStyle = '#E4DCD2';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, boxY, width - 72, boxH);

    ctx.fillStyle = '#4A443F';
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    noteLines.forEach((ln, idx) => {
      ctx.fillText(ln, width / 2, boxY + 24 + idx * 22);
    });
  }

  return canvas.toDataURL('image/png');
};
