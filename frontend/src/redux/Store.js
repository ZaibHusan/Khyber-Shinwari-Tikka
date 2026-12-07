import { configureStore } from '@reduxjs/toolkit';
import storeReducer from './storeSlice';
import fulfillmentReducer from './fulfillmentSlice';
import cartReducer from './cartSlice';

export const store = configureStore({
  reducer: {
    storeData: storeReducer,
    fulfillment: fulfillmentReducer,
    cart: cartReducer,
  },
});

export default store;
