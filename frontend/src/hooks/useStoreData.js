import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getStoreSettingsApi,
  getCategoriesApi,
  getProductsApi,
  getDrinksApi,
  getDealsApi,
} from '../api/storeApi';
import {
  setStoreLoading,
  setStoreError,
  setAllStoreData,
} from '../redux/storeSlice';
import {
  setTableFromQR,
  syncDeliveryFeeFromSettings,
} from '../redux/fulfillmentSlice';

export function useStoreData() {
  const dispatch = useDispatch();
  const {
    settings,
    categories,
    products,
    drinks,
    deals,
    loading,
    error,
    hasFetched,
  } = useSelector((state) => state.storeData);

  // Detect Table QR scan (e.g. /?table=4) on initial visit
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tableParam = params.get('table');
    if (tableParam && tableParam.trim()) {
      const label = tableParam.toLowerCase().includes('table')
        ? tableParam.trim()
        : `Table ${tableParam.trim()}`;
      dispatch(setTableFromQR(label));
    }
  }, [dispatch]);

  // Load Store Settings + Menu + Deals in parallel once
  useEffect(() => {
    if (hasFetched) return;

    const loadStorefront = async () => {
      try {
        dispatch(setStoreLoading(true));
        const [setRes, catRes, prodRes, drinkRes, dealRes] = await Promise.all([
          getStoreSettingsApi(),
          getCategoriesApi(),
          getProductsApi(),
          getDrinksApi(),
          getDealsApi(),
        ]);

        const loadedSettings = setRes.data?.data || null;
        dispatch(
          setAllStoreData({
            settings: loadedSettings,
            categories: catRes.data?.data || [],
            products: prodRes.data?.data || [],
            drinks: drinkRes.data?.data || [],
            deals: dealRes.data?.data || [],
          })
        );

        // Keep saved delivery fee aligned if Admin changed prices
        if (loadedSettings?.deliveryZones) {
          dispatch(syncDeliveryFeeFromSettings(loadedSettings.deliveryZones));
        }
      } catch (err) {
        dispatch(
          setStoreError(
            err.response?.data?.message ||
              'Unable to load menu right now. Please refresh.'
          )
        );
      }
    };

    loadStorefront();
  }, [dispatch, hasFetched]);

  return {
    settings,
    categories,
    products,
    drinks,
    deals,
    loading,
    error,
  };
}
