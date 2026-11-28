import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  items: [],
  loading: false,
  submitting: false,
  error: null,
  hasFetched: false,
};

const categorySlice = createSlice({
  name: "category",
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
    setCategories: (state, action) => {
      state.items = action.payload;
      state.hasFetched = true;
      state.loading = false;
      state.error = null;
    },
    addCategoryToStore: (state, action) => {
      state.items.push(action.payload);
      state.items.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    },
    updateCategoryInStore: (state, action) => {
      const updated = action.payload;
      const idx = state.items.findIndex((c) => c._id === updated._id);
      if (idx !== -1) {
        state.items[idx] = updated;
        state.items.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
      }
    },
    removeCategoryFromStore: (state, action) => {
      state.items = state.items.filter((c) => c._id !== action.payload);
    },
    setReorderedCategories: (state, action) => {
      state.items = action.payload;
    },
  },
});

export const {
  setLoading,
  setSubmitting,
  setError,
  setCategories,
  addCategoryToStore,
  updateCategoryInStore,
  removeCategoryFromStore,
  setReorderedCategories,
} = categorySlice.actions;

export default categorySlice.reducer;
