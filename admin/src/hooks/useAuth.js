import { useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { setUser, setLoading, clearAuth } from "../redux/authSlice";
import {
  verifyAuthApi,
  loginAuthApi,
  logoutAuthApi,
} from "../api/authApi";

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, isLoggedIn, isLoading } = useSelector((state) => state.auth);

  const checkAuthStatus = useCallback(async () => {
    dispatch(setLoading(true));
    try {
      const response = await verifyAuthApi();
      if (response.data?.success) {
        dispatch(setUser({ name: "Zaib", role: "admin" }));
      } else {
        dispatch(clearAuth());
      }
    } catch {
      dispatch(clearAuth());
    }
  }, [dispatch]);

  const login = async (credentials) => {
    try {
      const response = await loginAuthApi(credentials);

      if (response.data?.success) {
        // Set user directly without toggling global isLoading
        // so Login -> Dashboard transitions smoothly without flashing Loader
        dispatch(setUser({ name: "Zaib", role: "admin" }));
        return { success: true };
      }

      return {
        success: false,
        message: response.data?.message || "Invalid email or password.",
      };
    } catch (error) {
      const message =
        error.response?.data?.message || "Unable to sign in. Please try again.";
      return { success: false, message };
    }
  };

  const logout = async () => {
    try {
      await logoutAuthApi();
      dispatch(clearAuth());
      return { success: true };
    } catch (error) {
      console.error("Logout failed:", error);
      // Always clear local auth state even if server call fails
      dispatch(clearAuth());
      return { success: true };
    }
  };

  return { user, isLoggedIn, isLoading, checkAuthStatus, login, logout };
};
