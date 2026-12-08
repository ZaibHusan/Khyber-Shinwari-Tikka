import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  items: [],
  loading: false,
  submitting: false,
  error: null,
  hasFetched: false,
};

const productSlice = createSlice({
  name: "product",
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
    setProducts: (state, action) => {
      state.items = action.payload;
      state.hasFetched = true;
      state.loading = false;
      state.error = null;
    },
    addProductToStore: (state, action) => {
      state.items.unshift(action.payload);
    },
    updateProductInStore: (state, action) => {
      const updated = action.payload;
      const idx = state.items.findIndex((p) => p._id === updated._id);
      if (idx !== -1) {
        state.items[idx] = updated;
      }
    },
    removeProductFromStore: (state, action) => {
      state.items = state.items.filter((p) => p._id !== action.payload);
    },
    invalidateProducts: (state) => {
      state.hasFetched = false;
    },
  },
});

export const {
  setLoading,
  setSubmitting,
  setError,
  setProducts,
  addProductToStore,
  updateProductInStore,
  removeProductFromStore,
  invalidateProducts,
} = productSlice.actions;

export default productSlice.reducer;