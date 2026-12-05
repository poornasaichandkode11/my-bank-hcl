import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

export function AdminRoute() {
  const role = useSelector((state) => state.auth.user?.role);
  return role === "ADMIN" ? <Outlet /> : <Navigate to="/accounts" replace />;
}
