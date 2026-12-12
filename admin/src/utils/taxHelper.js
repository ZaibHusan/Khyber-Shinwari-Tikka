// Shared client-side tax preview matching backend/utils/kpra.util.js calculateOrderTax
const DIGITAL_METHODS = new Set(['easypaisa', 'jazzcash', 'bank']);

export function computeTaxPreview({
  subtotal = 0,
  discount = 0,
  deliveryFee = 0,
  paymentMethod = 'cod',
  orderChannel = 'web',
  kpraConfig = null,
}) {
  const cfg = kpraConfig || {};
  const enabled =
    Boolean(cfg.enabled) &&
    (cfg.verified === undefined || Boolean(cfg.verified)) &&
    (orderChannel === 'local' ? cfg.enableLocal !== false : cfg.enableOnline !== false);

  const netFood = Math.max(0, Number(subtotal || 0) - Number(discount || 0));
  const safeDelivery = Math.max(0, Number(deliveryFee || 0));

  if (!enabled) {
    return {
      applicable: false,
      showBreakdown: false,
      taxMode: 'none',
      taxRate: 0,
      taxableAmount: 0,
      taxAmount: 0,
      totalAmount: Math.round((netFood + safeDelivery) * 100) / 100,
    };
  }

  const isCard = paymentMethod === 'card';
  const isDigital = DIGITAL_METHODS.has(paymentMethod);
  const taxMode = cfg.taxMode === 'inclusive' ? 'inclusive' : 'exclusive';
  const rawRate = isCard
    ? cfg.cardTaxRate ?? 5
    : isDigital
      ? cfg.digitalTaxRate ?? 5
      : cfg.cashTaxRate ?? 15;
  const taxRate = Math.max(0, Math.min(100, Number(rawRate)));
  const taxDelivery = Boolean(cfg.taxDeliveryFee);
  const baseWithOptionalDelivery = netFood + (taxDelivery ? safeDelivery : 0);
  const untaxedDelivery = taxDelivery ? 0 : safeDelivery;

  if (taxRate <= 0 || baseWithOptionalDelivery <= 0) {
    return {
      applicable: true,
      showBreakdown: cfg.showTaxBreakdown !== false,
      taxMode,
      taxRate,
      taxableAmount: Math.round(baseWithOptionalDelivery * 100) / 100,
      taxAmount: 0,
      totalAmount: Math.round((netFood + safeDelivery) * 100) / 100,
    };
  }

  let taxableAmount;
  let taxAmount;
  let totalAmount;

  if (taxMode === 'inclusive') {
    taxableAmount = Math.round((baseWithOptionalDelivery / (1 + taxRate / 100)) * 100) / 100;
    taxAmount = Math.round((baseWithOptionalDelivery - taxableAmount) * 100) / 100;
    totalAmount = Math.round((baseWithOptionalDelivery + untaxedDelivery) * 100) / 100;
  } else {
    taxableAmount = Math.round(baseWithOptionalDelivery * 100) / 100;
    taxAmount = Math.round(((taxableAmount * taxRate) / 100) * 100) / 100;
    totalAmount = Math.round((taxableAmount + taxAmount + untaxedDelivery) * 100) / 100;
  }

  return {
    applicable: true,
    showBreakdown: cfg.showTaxBreakdown !== false,
    taxMode,
    taxRate,
    taxableAmount,
    taxAmount,
    totalAmount,
  };
}
