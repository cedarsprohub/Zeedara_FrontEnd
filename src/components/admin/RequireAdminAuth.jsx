import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAdminAuth } from "../../context/AdminAuthContext.js";
import { useIdleSignOut } from "../../pages/Admin/Settings/useIdleSignOut";
import { CHANGE_PASSWORD_PATH } from "../../api/admin/passwordChangeSignal";

function RequireAdminAuth() {
  const { isAuthenticated, isLoading, mustChangePassword } = useAdminAuth();
  const location = useLocation();
  // Settings → Security "Sign out after inactivity", for the whole console.
  useIdleSignOut();

  // The provider is still confirming the token against /users/me. Rendering
  // nothing beats flashing the dashboard and then bouncing to the login.
  if (isLoading) return null;

  // `isAuthenticated` tracks the token store, which the provider clears when
  // /users/me fails or comes back as a non-ADMIN account — so a valid-looking
  // token for the wrong kind of account lands here too, not just a missing one.
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  // Still on a password someone else chose (the old emailed temporary
  // password): the API refuses everything else until it's replaced, so the
  // only screen worth showing is "Choose a new password".
  const onChangePassword = location.pathname === CHANGE_PASSWORD_PATH;
  if (mustChangePassword && !onChangePassword) {
    return <Navigate to={CHANGE_PASSWORD_PATH} replace />;
  }
  if (!mustChangePassword && onChangePassword) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}

export default RequireAdminAuth;
