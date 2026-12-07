import { createSlice } from '@reduxjs/toolkit';

const CART_KEY = 'kst_cart';

const loadSavedCart = () => {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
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
      const newItem = action.payload;
      const idx = state.items.findIndex(
        (item) => item.cartKey === newItem.cartKey
      );
      if (idx !== -1) {
        state.items[idx].qty += newItem.qty || 1;
      } else {
        state.items.push({ ...newItem, qty: newItem.qty || 1 });
      }
      persistCart(state.items);
    },
    updateCartQty: (state, action) => {
      const { cartKey, qty } = action.payload;
      if (qty <= 0) {
        state.items = state.items.filter((i) => i.cartKey !== cartKey);
      } else {
        const target = state.items.find((i) => i.cartKey === cartKey);
        if (target) target.qty = qty;
      }
      persistCart(state.items);
    },
    removeFromCart: (state, action) => {
      state.items = state.items.filter((i) => i.cartKey !== action.payload);
      persistCart(state.items);
    },
    clearCart: (state) => {
      state.items = [];
      persistCart([]);
    },
  },
});

export const {
  openCartDrawer,
  closeCartDrawer,
  addToCart,
  updateCartQty,
  removeFromCart,
  clearCart,
} = cartSlice.actions;

export default cartSlice.reducer;
