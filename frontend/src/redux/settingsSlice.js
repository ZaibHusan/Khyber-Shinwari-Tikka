import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  data: null,
  loading: false,
  error: null,
  hasFetched: false,
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    setSettings: (state, action) => {
      state.data = action.payload || null;
      state.hasFetched = true;
      state.loading = false;
      state.error = null;
    },
  },
});

export const { setLoading, setError, setSettings } = settingsSlice.actions;

export default settingsSlice.reducer;
