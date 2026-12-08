import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  items: [],
  counts: {
    all: 0,
    repeat: 0,
    blocked: 0,
  },
  loading: false,
  updatingPhone: null,
  error: null,
  hasFetched: false,
};

const customerSlice = createSlice({
  name: 'customer',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setUpdatingPhone: (state, action) => {
      state.updatingPhone = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    setCustomersData: (state, action) => {
      const payload = action.payload || {};
      state.items = Array.isArray(payload.customers) ? payload.customers : [];
      state.counts = payload.counts || initialState.counts;
      state.hasFetched = true;
      state.error = null;
    },
    updateCustomerBlockInStore: (state, action) => {
      const { phone, isBlocked } = action.payload || {};
      if (!phone) return;
      state.items = state.items.map((item) =>
        item.phone === phone ? { ...item, isBlocked } : item
      );
      const blockedCount = state.items.filter((item) => item.isBlocked).length;
      state.counts = {
        ...state.counts,
        blocked: blockedCount,
      };
    },
  },
});

export const {
  setLoading,
  setUpdatingPhone,
  setError,
  setCustomersData,
  updateCustomerBlockInStore,
} = customerSlice.actions;

export default customerSlice.reducer;
