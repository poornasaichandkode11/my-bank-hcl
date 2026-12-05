import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { Loader } from "../components/Loader/Loader.jsx";

export function ProtectedRoute() {
  const { initialized, isAuthenticated } = useSelector((state) => state.auth);
  const location = useLocation();
  if (!initialized) return <Loader label="Restoring secure session" />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
