import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  data: null,
  loading: false,
  saving: false,
  bannerBusy: false,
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
    setSaving: (state, action) => {
      state.saving = action.payload;
    },
    setBannerBusy: (state, action) => {
      state.bannerBusy = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    setSettings: (state, action) => {
      state.data = action.payload;
      state.hasFetched = true;
      state.loading = false;
      state.error = null;
    },
    setBannersInStore: (state, action) => {
      if (state.data) {
        state.data.banners = action.payload;
      }
    },
  },
});

export const {
  setLoading,
  setSaving,
  setBannerBusy,
  setError,
  setSettings,
  setBannersInStore,
} = settingsSlice.actions;

export default settingsSlice.reducer;
