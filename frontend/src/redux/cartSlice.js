import { createSlice } from '@reduxjs/toolkit';

const CART_KEY = 'kst_cart';
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

// Load saved cart items (ignore old non-Mongo demo items)
const loadSavedCart = () => {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => OBJECT_ID_REGEX.test(String(item.itemId || '')));
  } catch {
    return [];
  }
};

const persistCart = (items) => {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
};

const buildCartKey = (item) => {
  const extrasKey = Array.isArray(item.extras)
    ? [...item.extras].sort().join('|')
    : '';
  return [
    item.itemType,
    item.itemId,
    item.variantId || item.variantName || 'base',
    item.spiceLevel || '',
    extrasKey,
  ].join('::');
};

const initialState = {
  items: loadSavedCart(),
  drawerOpen: false,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    openCartDrawer: (state) => {
      state.drawerOpen = true;
    },
    closeCartDrawer: (state) => {
      state.drawerOpen = false;
    },
    addToCart: (state, action) => {
      const payload = action.payload;
      const key = buildCartKey(payload);
      const qtyToAdd = Math.max(1, Number(payload.qty) || 1);
      const existing = state.items.find((i) => i.id === key);

      if (existing) {
        existing.qty += qtyToAdd;
      } else {
        const unitPrice = Number(payload.priceValue) || 0;
        state.items.push({
          id: key,
          cartKey: key,
          itemType: payload.itemType || 'product',
          itemId: payload.itemId,
          variantId: payload.variantId || undefined,
          variantName: payload.variantName || '',
          spiceLevel: payload.spiceLevel || '',
          extras: Array.isArray(payload.extras) ? payload.extras : [],
          title: payload.title,
          image: payload.image || '',
          priceValue: unitPrice,
          qty: qtyToAdd,
        });
      }

      persistCart(state.items);
    },
    changeCartQty: (state, action) => {
      const { id, delta } = action.payload;
      state.items = state.items
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0);
      persistCart(state.items);
    },
    removeCartItem: (state, action) => {
      state.items = state.items.filter((i) => i.id !== action.payload);
      persistCart(state.items);
    },
    clearCart: (state) => {
      state.items = [];
      state.drawerOpen = false;
      persistCart([]);
    },
  },
});

export const {
  openCartDrawer,
  closeCartDrawer,
  addToCart,
  changeCartQty,
  removeCartItem,
  clearCart,
} = cartSlice.actions;

export default cartSlice.reducer;
