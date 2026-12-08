// Strict EMVCo / Raast (000201...) & Easypaisa P2P (000202...) TLV + CRC-16 validation helpers

const ASCII_PRINTABLE_RE = /^[\x20-\x7E]+$/;
const TWO_DIGIT_RE = /^\d{2}$/;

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
 * Inspect and cryptographically checksum-verify an uploaded Easypaisa or Raast QR string.
 */
export const inspectPaymentQr = (rawQr) => {
  const trimmed = String(rawQr || '').trim();
  if (!trimmed || trimmed.length > 600 || !ASCII_PRINTABLE_RE.test(trimmed)) {
    return { valid: false, error: 'QR payload contains invalid characters or exceeds limit.' };
  }

  const tags = parseTlvTags(trimmed);
  if (!tags || tags.length < 3) {
    return { valid: false, error: 'QR payload is not valid TLV payment data.' };
  }

  const version = tags.find((t) => t.tag === '00')?.val;
  const lastTag = tags[tags.length - 1];

  if (version === '01') {
    if (lastTag.tag !== '63' || lastTag.val.length !== 4) {
      return { valid: false, error: 'EMVCo / Raast QR must end with a valid 4-character CRC tag (63).' };
    }
    const expectedCrc = computeCrc16Ccitt(trimmed.slice(0, -4));
    if (expectedCrc !== lastTag.val.toUpperCase()) {
      return { valid: false, error: 'EMVCo / Raast QR checksum (CRC-16) mismatch.' };
    }
    const hasMerchantOrCurrency =
      tags.some((t) => Number(t.tag) >= 26 && Number(t.tag) <= 51) &&
      tags.some((t) => t.tag === '53');
    if (!hasMerchantOrCurrency) {
      return { valid: false, error: 'Missing required Raast merchant or currency tags.' };
    }
    return { valid: true, format: 'emvco_raast' };
  }

  if (version === '02') {
    if (lastTag.tag !== '10' || lastTag.val.length !== 4) {
      return { valid: false, error: 'Easypaisa QR must end with a valid 4-character CRC tag (10).' };
    }
    const expectedCrc = computeCrc16Ccitt(trimmed.slice(0, -4));
    if (expectedCrc !== lastTag.val.toUpperCase()) {
      return { valid: false, error: 'Easypaisa QR checksum (CRC-16) mismatch.' };
    }
    const ibanTag = tags.find((t) => t.tag === '04')?.val || '';
    if (ibanTag.length < 10) {
      return { valid: false, error: 'Easypaisa QR is missing a valid account / IBAN field (Tag 04).' };
    }
    return { valid: true, format: 'easypaisa_p2p' };
  }

  return {
    valid: false,
    error: 'Unsupported QR format. Upload an Easypaisa or Raast payment QR.',
  };
};
