import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEY = 'kst_fulfillment';

// Load saved location choice from localStorage
const loadSavedLocation = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

// Save location choice to localStorage
const saveLocation = (state) => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        orderType: state.orderType,
        area: state.area,
        deliveryFee: state.deliveryFee,
        tableNumber: state.tableNumber,
        hasSelectedLocation: state.hasSelectedLocation,
      })
    );
  } catch {
    // Ignore storage errors
  }
};

const saved = loadSavedLocation();

const initialState = {
  // User's chosen order mode & area
  orderType: saved?.orderType || 'delivery',
  area: saved?.area || '',
  deliveryFee: Number(saved?.deliveryFee || 0),
  tableNumber: saved?.tableNumber || '',
  hasSelectedLocation: Boolean(saved?.hasSelectedLocation),
  locationModalOpen: true,

  // Delivery areas fetched from backend (/api/settings)
  deliveryZones: [],
  loading: false,
  error: null,
  hasFetched: false,
};

const fulfillmentSlice = createSlice({
  name: 'fulfillment',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    setDeliveryZones: (state, action) => {
      const zones = Array.isArray(action.payload) ? action.payload : [];
      state.deliveryZones = zones.filter((z) => z.isActive !== false);
      state.hasFetched = true;
      state.loading = false;
      state.error = null;

      // Update saved delivery fee if admin changed it
      if (state.orderType === 'delivery' && state.area) {
        const match = state.deliveryZones.find(
          (z) => z.areaName.trim().toLowerCase() === state.area.trim().toLowerCase()
        );
        if (match) {
          state.deliveryFee = Number(match.deliveryFee || 0);
          saveLocation(state);
        }
      }
    },
    openLocationModal: (state) => {
      state.locationModalOpen = true;
    },
    closeLocationModal: (state) => {
      state.locationModalOpen = false;
    },
    setFulfillment: (state, action) => {
      const { orderType, area = '', deliveryFee = 0, tableNumber = '' } = action.payload;
      state.orderType = orderType;
      state.area = area;
      state.deliveryFee = Number(deliveryFee || 0);
      state.tableNumber = tableNumber;
      state.hasSelectedLocation = true;
      state.locationModalOpen = false;
      saveLocation(state);
    },
    setTableFromQR: (state, action) => {
      state.orderType = 'dine_in';
      state.tableNumber = action.payload;
      state.area = '';
      state.deliveryFee = 0;
      state.hasSelectedLocation = true;
      state.locationModalOpen = false;
      saveLocation(state);
    },
  },
});

export const {
  setLoading,
  setError,
  setDeliveryZones,
  openLocationModal,
  closeLocationModal,
  setFulfillment,
  setTableFromQR,
} = fulfillmentSlice.actions;

export default fulfillmentSlice.reducer;
