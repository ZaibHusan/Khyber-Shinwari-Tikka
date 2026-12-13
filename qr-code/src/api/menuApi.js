import api from './api';

export const getMenuBundleApi = async () => {
  const [cats, prods, deals, drinks] = await Promise.all([
    api.get('/categories'),
    api.get('/products'),
    api.get('/deals'),
    api.get('/drinks'),
  ]);
  return {
    categories: cats.data?.data || [],
    products: prods.data?.data || [],
    deals: deals.data?.data || [],
    drinks: drinks.data?.data || [],
  };
};
