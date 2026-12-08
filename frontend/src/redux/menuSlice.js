import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  categories: [],
  products: [],
  deals: [],
  drinks: [],
  loading: false,
  error: null,
  hasFetched: false,
};

const menuSlice = createSlice({
  name: 'menu',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    setMenuData: (state, action) => {
      const { categories = [], products = [], deals = [], drinks = [] } =
        action.payload || {};
      state.categories = categories;
      state.products = products;
      state.deals = deals;
      state.drinks = drinks;
      state.hasFetched = true;
      state.loading = false;
      state.error = null;
    },
  },
});

export const { setLoading, setError, setMenuData } = menuSlice.actions;

export default menuSlice.reducer;