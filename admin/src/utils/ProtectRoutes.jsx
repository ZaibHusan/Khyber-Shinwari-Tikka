import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Loader from "../components/Loader/Loader";

export default function ProtectRoutes({ children }) {
  const { isLoggedIn, isLoading } = useAuth();

  if (isLoading) {
    return <Loader label="Checking access..." />;
  }

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
