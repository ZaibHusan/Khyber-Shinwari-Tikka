export const GA_MEASUREMENT_ID = 'G-K2DVC30V2D';

function canTrack() {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return false;
  }
  const host = window.location?.hostname || '';
  return host === 'shinwaritikka.com' || host === 'www.shinwaritikka.com';
}

export function trackEvent(eventName, params = {}) {
  if (!canTrack()) return;
  try {
    window.gtag('event', eventName, params);
  } catch {
    // Never block UI or ordering if analytics is blocked
  }
}

export function trackPageView(pathname = '/', search = '') {
  if (!canTrack()) return;
  try {
    const pagePath = `${pathname}${search || ''}`;
    window.gtag('event', 'page_view', {
      page_title: document.title,
      page_location: window.location.href,
      page_path: pagePath,
      send_to: GA_MEASUREMENT_ID,
    });
  } catch {
    // Ignore tracking errors
  }
}

export function trackViewItem({ id, name, category, price = 0, variant = '' } = {}) {
  if (!name) return;
  const numPrice = Number(price || 0);
  trackEvent('view_item', {
    currency: 'PKR',
    value: numPrice,
    items: [
      {
        item_id: String(id || name),
        item_name: String(name),
        item_category: String(category || 'Menu'),
        ...(variant ? { item_variant: String(variant) } : {}),
        price: numPrice,
        quantity: 1,
      },
    ],
  });
}

export function trackAddToCart(entry = {}) {
  const name = entry.title || entry.name;
  if (!name) return;
  const price = Number(entry.priceValue ?? entry.price ?? 0);
  const qty = Number(entry.qty || 1);
  trackEvent('add_to_cart', {
    currency: 'PKR',
    value: price * qty,
    items: [
      {
        item_id: String(entry.itemId || entry.id || name),
        item_name: String(name),
        item_category: String(entry.itemType || 'product'),
        ...(entry.variantName ? { item_variant: String(entry.variantName) } : {}),
        price,
        quantity: qty,
      },
    ],
  });
}

export function trackBeginCheckout(cartItems = [], subtotal = 0, orderType = 'delivery') {
  if (!Array.isArray(cartItems) || cartItems.length === 0) return;
  trackEvent('begin_checkout', {
    currency: 'PKR',
    value: Number(subtotal || 0),
    order_type: orderType,
    items: cartItems.map((it) => ({
      item_id: String(it.itemId || it.id || it.title),
      item_name: String(it.title || it.name || 'Item'),
      item_category: String(it.itemType || 'product'),
      ...(it.variantName ? { item_variant: String(it.variantName) } : {}),
      price: Number(it.priceValue || 0),
      quantity: Number(it.qty || 1),
    })),
  });
}

export function trackPurchase(order, mode = 'website') {
  if (!order?.orderCode) return;
  const total = Number(order.totalAmount || 0);
  const items = Array.isArray(order.items) ? order.items : [];

  trackEvent('purchase', {
    transaction_id: String(order.orderCode),
    currency: 'PKR',
    value: total,
    shipping: Number(order.deliveryFee || 0),
    tax: Number(order.taxAmount || 0),
    payment_type: String(order.paymentMethod || 'cod'),
    order_type: String(order.orderType || 'delivery'),
    order_channel: mode,
    items: items.map((it) => ({
      item_id: String(it.itemId || it._id || it.name),
      item_name: String(it.name || 'Item'),
      ...(it.variantName ? { item_variant: String(it.variantName) } : {}),
      price: Number(it.unitPrice || 0),
      quantity: Number(it.qty || 1),
    })),
  });

  if (mode === 'whatsapp') {
    trackEvent('whatsapp_order_click', {
      currency: 'PKR',
      value: total,
      order_type: String(order.orderType || 'delivery'),
      source: 'checkout_whatsapp_order',
    });
  }
}
