import { configureStore } from '@reduxjs/toolkit';
import fulfillmentReducer from './fulfillmentSlice';
import settingsReducer from './settingsSlice';
import menuReducer from './menuSlice';
import cartReducer from './cartSlice';

export const store = configureStore({
  reducer: {
    fulfillment: fulfillmentReducer,
    settings: settingsReducer,
    menu: menuReducer,
    cart: cartReducer,
  },
});

export default store;
