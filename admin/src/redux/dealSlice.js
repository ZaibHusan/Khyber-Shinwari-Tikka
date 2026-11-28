import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  items: [],
  loading: false,
  submitting: false,
  error: null,
  hasFetched: false,
};

const dealSlice = createSlice({
  name: 'deal',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setSubmitting: (state, action) => {
      state.submitting = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    setDeals: (state, action) => {
      state.items = action.payload;
      state.hasFetched = true;
      state.loading = false;
      state.error = null;
    },
    addDealToStore: (state, action) => {
      state.items.unshift(action.payload);
    },
    updateDealInStore: (state, action) => {
      const updated = action.payload;
      const idx = state.items.findIndex((d) => d._id === updated._id);
      if (idx !== -1) {
        state.items[idx] = updated;
      }
    },
    removeDealFromStore: (state, action) => {
      state.items = state.items.filter((d) => d._id !== action.payload);
    },
  },
});

export const {
  setLoading,
  setSubmitting,
  setError,
  setDeals,
  addDealToStore,
  updateDealInStore,
  removeDealFromStore,
} = dealSlice.actions;

export default dealSlice.reducer;