import QRCode from 'qrcode';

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

  return `${parts.day}${parts.month}${parts.year}${parts.hour}${parts.minute}`;
};

export const buildDynamicPaymentQr = (
  rawPayload,
  { amount = 0, billNumber = '' } = {}
) => {
  const clean = String(rawPayload || '').trim();
  const parsed = parseTlvTags(clean);
  if (!parsed) {
    return { payload: clean, isDynamic: false, compatHint: '' };
  }

  const numAmount = Math.round(Number(amount || 0));
  const tag00 = parsed.find((t) => t.tag === '00')?.val;
  const isEasypaisaP2p = tag00 === '0002' || clean.startsWith('00040002');
  const isEmvcoRaast = tag00 === '01' && parsed.some((t) => t.tag === '63');

  if (isEasypaisaP2p) {
    const out = parsed.filter((t) => t.tag !== '04' && t.tag !== '07');
    if (numAmount > 0) {
      out.push({ tag: '04', val: String(numAmount) });
    }
    out.push({ tag: '07', val: buildFutureEasypaisaExpiry(7) });
    return {
      payload: serializeTlvTags(out),
      isDynamic: numAmount > 0,
      compatHint: 'Scan with Easypaisa App',
    };
  }

  if (isEmvcoRaast) {
    const out = parsed.filter(
      (t) => t.tag !== '01' && t.tag !== '54' && t.tag !== '62' && t.tag !== '63'
    );
    out.splice(1, 0, { tag: '01', val: numAmount > 0 ? '12' : '11' });
    if (numAmount > 0) {
      out.push({ tag: '54', val: String(numAmount) });
    }
    if (billNumber) {
      const refVal = String(billNumber).slice(0, 20);
      out.push({
        tag: '62',
        val: serializeTlvTags([{ tag: '01', val: refVal }]),
      });
    }
    const bodyWithCrcTag = `${serializeTlvTags(out)}6304`;
    const crc = computeCrc16Ccitt(bodyWithCrcTag);
    return {
      payload: `${bodyWithCrcTag}${crc}`,
      isDynamic: numAmount > 0,
      compatHint: 'Scan with Raast / Any Pakistani Bank App',
    };
  }

  return { payload: clean, isDynamic: false, compatHint: '' };
};

export const generateQrDataUrl = (text, width = 220) =>
  QRCode.toDataURL(String(text || ''), {
    margin: 2,
    width,
    errorCorrectionLevel: 'M',
    color: { dark: '#1D1A17', light: '#FFFFFF' },
  });
