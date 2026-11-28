import React, { useEffect } from "react";
import AppRoutes from "./routes/AppRoutes";
import { useAuth } from "./hooks/useAuth";
import Loader from "./components/Loader/Loader";

export default function App() {
  const { checkAuthStatus, isLoading } = useAuth();

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  if (isLoading) {
    return <Loader label="Verifying your session..." />;
  }

  return <AppRoutes />;
}
