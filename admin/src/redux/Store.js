import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import categoryReducer from './categorySlice';
import drinkReducer from './drinkSlice';
import productReducer from './productSlice';
import dealReducer from './dealSlice';
import settingsReducer from './settingsSlice';
import orderReducer from './orderSlice';
import customerReducer from './customerSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    category: categoryReducer,
    drink: drinkReducer,
    product: productReducer,
    deal: dealReducer,
    settings: settingsReducer,
    order: orderReducer,
    customer: customerReducer,
  },
});

export default store;