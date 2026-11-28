import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  items: [],
  loading: false,
  submitting: false,
  error: null,
  hasFetched: false,
};

const drinkSlice = createSlice({
  name: "drink",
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
    setDrinks: (state, action) => {
      state.items = action.payload;
      state.hasFetched = true;
      state.loading = false;
      state.error = null;
    },
    addDrinkToStore: (state, action) => {
      state.items.unshift(action.payload);
    },
    updateDrinkInStore: (state, action) => {
      const updated = action.payload;
      const idx = state.items.findIndex((d) => d._id === updated._id);
      if (idx !== -1) {
        state.items[idx] = updated;
      }
    },
    removeDrinkFromStore: (state, action) => {
      state.items = state.items.filter((d) => d._id !== action.payload);
    },
  },
});

export const {
  setLoading,
  setSubmitting,
  setError,
  setDrinks,
  addDrinkToStore,
  updateDrinkInStore,
  removeDrinkFromStore,
} = drinkSlice.actions;

export default drinkSlice.reducer;
