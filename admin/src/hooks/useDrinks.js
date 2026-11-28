import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  getAdminDrinksApi,
  createDrinkApi,
  updateDrinkApi,
  deleteDrinkApi,
} from "../api/drinkApi";
import {
  setLoading,
  setSubmitting,
  setError,
  setDrinks,
  addDrinkToStore,
  updateDrinkInStore,
  removeDrinkFromStore,
} from "../redux/drinkSlice";

const extractErrorMessage = (err, fallback) => {
  const data = err?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    const firstFieldErrors = Object.values(data.errors).flat();
    if (firstFieldErrors.length > 0) return firstFieldErrors[0];
  }
  return data?.message || err?.message || fallback;
};

export const useDrinks = () => {
  const dispatch = useDispatch();
  const { items, loading, submitting, error, hasFetched } = useSelector(
    (state) => state.drink
  );

  const fetchDrinks = useCallback(
    async (force = false) => {
      if (hasFetched && !force) return;
      dispatch(setLoading(true));
      dispatch(setError(null));
      try {
        const res = await getAdminDrinksApi();
        if (res.data?.success) {
          dispatch(setDrinks(res.data.data || []));
          return { success: true };
        }
        dispatch(setLoading(false));
        return { success: false, message: "Failed to load drinks." };
      } catch (err) {
        const msg = extractErrorMessage(err, "Unable to fetch drinks.");
        dispatch(setError(msg));
        dispatch(setLoading(false));
        return { success: false, message: msg };
      }
    },
    [dispatch, hasFetched]
  );

  const createDrink = async (formData) => {
    dispatch(setSubmitting(true));
    try {
      const res = await createDrinkApi(formData);
      if (res.data?.success && res.data?.data) {
        dispatch(addDrinkToStore(res.data.data));
        return { success: true, message: res.data.message || "Drink added!" };
      }
      return { success: false, message: res.data?.message || "Failed to add drink." };
    } catch (err) {
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to add drink."),
      };
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  const updateDrink = async (id, formData) => {
    dispatch(setSubmitting(true));
    try {
      const res = await updateDrinkApi(id, formData);
      if (res.data?.success && res.data?.data) {
        dispatch(updateDrinkInStore(res.data.data));
        return { success: true, message: res.data.message || "Drink updated!" };
      }
      return { success: false, message: res.data?.message || "Failed to update drink." };
    } catch (err) {
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to update drink."),
      };
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  const toggleDrinkAvailability = async (drink) => {
    const formData = new FormData();
    formData.append("isAvailable", String(!drink.isAvailable));
    return await updateDrink(drink._id, formData);
  };

  const deleteDrink = async (id) => {
    dispatch(setSubmitting(true));
    try {
      const res = await deleteDrinkApi(id);
      if (res.data?.success) {
        dispatch(removeDrinkFromStore(id));
        return { success: true, message: res.data.message || "Drink deleted!" };
      }
      return { success: false, message: res.data?.message || "Failed to delete drink." };
    } catch (err) {
      return {
        success: false,
        message: extractErrorMessage(err, "Failed to delete drink."),
      };
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  return {
    drinks: items,
    loading,
    submitting,
    error,
    hasFetched,
    fetchDrinks,
    createDrink,
    updateDrink,
    toggleDrinkAvailability,
    deleteDrink,
  };
};
