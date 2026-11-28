import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  getAdminProductsApi,
  createProductApi,
  updateProductApi,
  deleteProductApi,
} from "../api/productApi";
import {
  setLoading,
  setSubmitting,
  setError,
  setProducts,
  addProductToStore,
  updateProductInStore,
  removeProductFromStore,
} from "../redux/productSlice";

const extractErrorMessage = (err, fallback) => {
  const data = err?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    const firstErrors = Object.values(data.errors).flat();
    if (firstErrors.length > 0) return firstErrors[0];
  }
  return data?.message || err?.message || fallback;
};

export const useProducts = () => {
  const dispatch = useDispatch();
  const { items, loading, submitting, error, hasFetched } = useSelector(
    (state) => state.product
  );

  const fetchProducts = useCallback(
    async (force = false) => {
      if (hasFetched && !force) return;
      dispatch(setLoading(true));
      dispatch(setError(null));
      try {
        const res = await getAdminProductsApi();
        if (res.data?.success) {
          dispatch(setProducts(res.data.data || []));
          return { success: true };
        }
        dispatch(setLoading(false));
        return { success: false, message: "Failed to load products." };
      } catch (err) {
        const msg = extractErrorMessage(err, "Unable to fetch products.");
        dispatch(setError(msg));
        dispatch(setLoading(false));
        return { success: false, message: msg };
      }
    },
    [dispatch, hasFetched]
  );

  const createProduct = async (formData) => {
    dispatch(setSubmitting(true));
    try {
      const res = await createProductApi(formData);
      if (res.data?.success && res.data?.data) {
        dispatch(addProductToStore(res.data.data));
        return { success: true, message: res.data.message || "Dish created!" };
      }
      return { success: false, message: res.data?.message || "Creation failed." };
    } catch (err) {
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to create dish."),
      };
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  const updateProduct = async (id, formData) => {
    dispatch(setSubmitting(true));
    try {
      const res = await updateProductApi(id, formData);
      if (res.data?.success && res.data?.data) {
        dispatch(updateProductInStore(res.data.data));
        return { success: true, message: res.data.message || "Dish updated!" };
      }
      return { success: false, message: res.data?.message || "Update failed." };
    } catch (err) {
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to update dish."),
      };
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  const toggleProductAvailability = async (product) => {
    const formData = new FormData();
    formData.append("isAvailable", String(!product.isAvailable));
    return await updateProduct(product._id, formData);
  };

  const deleteProduct = async (id) => {
    dispatch(setSubmitting(true));
    try {
      const res = await deleteProductApi(id);
      if (res.data?.success) {
        dispatch(removeProductFromStore(id));
        return { success: true, message: res.data.message || "Dish deleted!" };
      }
      return { success: false, message: res.data?.message || "Delete failed." };
    } catch (err) {
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to delete dish."),
      };
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  return {
    products: items,
    loading,
    submitting,
    error,
    hasFetched,
    fetchProducts,
    createProduct,
    updateProduct,
    toggleProductAvailability,
    deleteProduct,
  };
};
