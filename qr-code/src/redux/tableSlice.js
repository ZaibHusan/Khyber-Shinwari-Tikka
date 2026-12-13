import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  cart: [],
  requestNote: '',
  tableCode: '',
};

const tableSlice = createSlice({
  name: 'table',
  initialState,
  reducers: {
    addCartItem: (state, action) => {
      const entry = action.payload;
      const sig = `${entry.itemType}::${entry.itemId}::${entry.variantName || ''}::${
        entry.spiceLevel || ''
      }::${(entry.extras || []).slice().sort().join('|')}`;
      const existing = state.cart.find((row) => row.sig === sig);
      if (existing) {
        existing.qty += entry.qty || 1;
      } else {
        state.cart.push({ ...entry, sig, qty: entry.qty || 1 });
      }
    },
    changeCartItemQty: (state, action) => {
      const { sig, delta } = action.payload;
      state.cart = state.cart
        .map((row) => (row.sig === sig ? { ...row, qty: row.qty + delta } : row))
        .filter((row) => row.qty > 0);
    },
    clearCart: (state) => {
      state.cart = [];
      state.requestNote = '';
    },
    setRequestNote: (state, action) => {
      state.requestNote = action.payload;
    },
    setTableCode: (state, action) => {
      state.tableCode = action.payload;
    },
    resetVisitState: (state) => {
      state.cart = [];
      state.requestNote = '';
      state.tableCode = '';
    },
  },
});

export const {
  addCartItem,
  changeCartItemQty,
  clearCart,
  setRequestNote,
  setTableCode,
  resetVisitState,
} = tableSlice.actions;

export default tableSlice.reducer;
