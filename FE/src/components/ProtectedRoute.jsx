import { Navigate, Outlet } from "react-router-dom";
import { isTokenValid } from "../utils/auth";

function ProtectedRoute() {
  return isTokenValid() ? <Outlet /> : <Navigate to="/login" replace />;
}

export default ProtectedRoute;
