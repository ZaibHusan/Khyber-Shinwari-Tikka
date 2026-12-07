import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEY = 'kst_fulfillment';

const loadSavedFulfillment = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveFulfillment = (state) => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        orderType: state.orderType,
        area: state.area,
        deliveryFee: state.deliveryFee,
        tableNumber: state.tableNumber,
        detectedAddress: state.detectedAddress,
        hasSelectedLocation: state.hasSelectedLocation,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
};

const saved = loadSavedFulfillment();

const initialState = {
  orderType: saved?.orderType || 'delivery',
  area: saved?.area || '',
  deliveryFee: Number(saved?.deliveryFee || 0),
  tableNumber: saved?.tableNumber || '',
  detectedAddress: saved?.detectedAddress || '',
  hasSelectedLocation: Boolean(saved?.hasSelectedLocation),
  // Show location popup on every fresh Home load (QR ?table= closes it automatically)
  locationModalOpen: true,
};

const fulfillmentSlice = createSlice({
  name: 'fulfillment',
  initialState,
  reducers: {
    openLocationModal: (state) => {
      state.locationModalOpen = true;
    },
    closeLocationModal: (state) => {
      state.locationModalOpen = false;
    },
    setFulfillment: (state, action) => {
      const {
        orderType,
        area = '',
        deliveryFee = 0,
        tableNumber = '',
        detectedAddress = '',
      } = action.payload;
      state.orderType = orderType;
      state.area = area;
      state.deliveryFee = Number(deliveryFee || 0);
      state.tableNumber = tableNumber;
      state.detectedAddress = detectedAddress;
      state.hasSelectedLocation = true;
      state.locationModalOpen = false;
      saveFulfillment(state);
    },
    setTableFromQR: (state, action) => {
      state.orderType = 'dine_in';
      state.tableNumber = action.payload;
      state.area = '';
      state.deliveryFee = 0;
      state.hasSelectedLocation = true;
      state.locationModalOpen = false;
      saveFulfillment(state);
    },
    syncDeliveryFeeFromSettings: (state, action) => {
      const zones = action.payload || [];
      if (state.orderType === 'delivery' && state.area) {
        const match = zones.find(
          (z) => z.areaName.trim().toLowerCase() === state.area.trim().toLowerCase()
        );
        if (match) {
          state.deliveryFee = Number(match.deliveryFee || 0);
          saveFulfillment(state);
        }
      }
    },
  },
});

export const {
  openLocationModal,
  closeLocationModal,
  setFulfillment,
  setTableFromQR,
  syncDeliveryFeeFromSettings,
} = fulfillmentSlice.actions;

export default fulfillmentSlice.reducer;
