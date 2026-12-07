import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  settings: null,
  categories: [],
  products: [],
  drinks: [],
  deals: [],
  loading: false,
  error: null,
  hasFetched: false,
};

const storeSlice = createSlice({
  name: 'storeData',
  initialState,
  reducers: {
    setStoreLoading: (state, action) => {
      state.loading = action.payload;
    },
    setStoreError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    setAllStoreData: (state, action) => {
      const { settings, categories, products, drinks, deals } = action.payload;
      state.settings = settings || null;
      state.categories = categories || [];
      state.products = products || [];
      state.drinks = drinks || [];
      state.deals = deals || [];
      state.loading = false;
      state.error = null;
      state.hasFetched = true;
    },
  },
});

export const { setStoreLoading, setStoreError, setAllStoreData } =
  storeSlice.actions;

export default storeSlice.reducer;
