import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getCategoriesApi } from '../api/categoryApi';
import { getProductsApi } from '../api/productApi';
import { getDealsApi } from '../api/dealApi';
import { getDrinksApi } from '../api/drinkApi';
import { setLoading, setError, setMenuData } from '../redux/menuSlice';

export function useMenu() {
  const dispatch = useDispatch();

  // 1. Redux state
  const { categories, products, deals, drinks, loading, error, hasFetched } =
    useSelector((state) => state.menu);

  // 2. Fetch categories, products, deals, and drinks in parallel
  const fetchMenu = async () => {
    try {
      dispatch(setLoading(true));
      dispatch(setError(null));

      const [catRes, prodRes, dealRes, drinkRes] = await Promise.all([
        getCategoriesApi(),
        getProductsApi(),
        getDealsApi(),
        getDrinksApi(),
      ]);

      dispatch(
        setMenuData({
          categories: catRes.data?.data || [],
          products: prodRes.data?.data || [],
          deals: dealRes.data?.data || [],
          drinks: drinkRes.data?.data || [],
        })
      );
    } catch (err) {
      dispatch(
        setError(
          err.response?.data?.message || 'Unable to load menu right now.'
        )
      );
    }
  };

  // 3. Auto-load once on mount
  useEffect(() => {
    if (!hasFetched && !loading) {
      fetchMenu();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasFetched]);

  return {
    categories,
    products,
    deals,
    drinks,
    loading,
    error,
    hasFetched,
    refetchMenu: fetchMenu,
  };
}