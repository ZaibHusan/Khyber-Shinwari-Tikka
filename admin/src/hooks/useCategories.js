import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  getAdminCategoriesApi,
  createCategoryApi,
  updateCategoryApi,
  reorderCategoriesApi,
  deleteCategoryApi,
} from "../api/categoryApi";
import {
  setLoading,
  setSubmitting,
  setError,
  setCategories,
  addCategoryToStore,
  updateCategoryInStore,
  removeCategoryFromStore,
  setReorderedCategories,
} from "../redux/categorySlice";
import { invalidateProducts } from "../redux/productSlice";

const extractErrorMessage = (err, fallback) => {
  const data = err?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    const firstFieldErrors = Object.values(data.errors).flat();
    if (firstFieldErrors.length > 0) return firstFieldErrors[0];
  }
  return data?.message || err?.message || fallback;
};

export const useCategories = () => {
  const dispatch = useDispatch();
  const { items, loading, submitting, error, hasFetched } = useSelector(
    (state) => state.category
  );

  const fetchCategories = useCallback(
    async (force = false) => {
      if (hasFetched && !force) return;
      dispatch(setLoading(true));
      dispatch(setError(null));
      try {
        const res = await getAdminCategoriesApi();
        if (res.data?.success) {
          dispatch(setCategories(res.data.data || []));
          return { success: true };
        }
        dispatch(setLoading(false));
        return { success: false, message: "Failed to load categories" };
      } catch (err) {
        const msg = extractErrorMessage(err, "Unable to fetch categories.");
        dispatch(setError(msg));
        dispatch(setLoading(false));
        return { success: false, message: msg };
      }
    },
    [dispatch, hasFetched]
  );

  const createCategory = async (formData) => {
    dispatch(setSubmitting(true));
    try {
      const res = await createCategoryApi(formData);
      if (res.data?.success && res.data?.data) {
        dispatch(addCategoryToStore(res.data.data));
        return { success: true, message: res.data.message || "Category created!" };
      }
      return { success: false, message: res.data?.message || "Creation failed." };
    } catch (err) {
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to create category."),
      };
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  const updateCategory = async (id, formData) => {
    dispatch(setSubmitting(true));
    try {
      const res = await updateCategoryApi(id, formData);
      if (res.data?.success && res.data?.data) {
        dispatch(updateCategoryInStore(res.data.data));
        return { success: true, message: res.data.message || "Category updated!" };
      }
      return { success: false, message: res.data?.message || "Update failed." };
    } catch (err) {
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to update category."),
      };
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  const toggleCategoryStatus = async (category) => {
    const formData = new FormData();
    formData.append("isActive", String(!category.isActive));
    return await updateCategory(category._id, formData);
  };

  const moveCategory = async (categoryId, direction) => {
    const currentIndex = items.findIndex((c) => c._id === categoryId);
    if (currentIndex === -1) return { success: false };

    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return { success: false };

    const previousOrder = items;
    const swapped = [...items];
    [swapped[currentIndex], swapped[targetIndex]] = [
      swapped[targetIndex],
      swapped[currentIndex],
    ];

    const optimisticList = swapped.map((cat, idx) => ({
      ...cat,
      displayOrder: idx + 1,
    }));

    dispatch(setReorderedCategories(optimisticList));

    try {
      const orderedIds = optimisticList.map((c) => c._id);
      const res = await reorderCategoriesApi(orderedIds);
      if (res.data?.success && res.data?.data) {
        dispatch(setReorderedCategories(res.data.data));
        return { success: true, message: "Category order updated" };
      }
      dispatch(setReorderedCategories(previousOrder));
      return { success: false, message: "Could not save new order." };
    } catch (err) {
      dispatch(setReorderedCategories(previousOrder));
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to reorder categories."),
      };
    }
  };

  const deleteCategory = async (id, options = {}) => {
    dispatch(setSubmitting(true));
    try {
      const res = await deleteCategoryApi(id, options);
      if (res.data?.success) {
        dispatch(removeCategoryFromStore(id));
        if (options.action === "transfer" || options.action === "delete_products") {
          dispatch(invalidateProducts());
        }
        if (options.action === "transfer") {
          fetchCategories(true);
        }
        return {
          success: true,
          message: res.data.message || "Category deleted!",
        };
      }
      return { success: false, message: res.data?.message || "Delete failed." };
    } catch (err) {
      const errData = err?.response?.data;
      if (
        err?.response?.status === 409 &&
        errData?.code === "CATEGORY_HAS_PRODUCTS"
      ) {
        return {
          success: false,
          requiresChoice: true,
          productCount: errData.productCount || 1,
          sampleNames: errData.sampleNames || [],
          message: errData.message,
        };
      }
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to delete category."),
      };
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  return {
    categories: items,
    loading,
    submitting,
    error,
    hasFetched,
    fetchCategories,
    createCategory,
    updateCategory,
    toggleCategoryStatus,
    moveCategory,
    deleteCategory,
  };
};
