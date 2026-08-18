import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function AdminRoute() {
  const { isAdmin, userLoading } = useAuth();
  if (userLoading) return <p className="muted">Chargement...</p>;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
