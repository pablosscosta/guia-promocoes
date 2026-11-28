import { Navigate, Outlet, useLocation } from "react-router";

import { useAuth } from "../../auth/context";
import { EmptyState, LoadingState } from "../../components/States";
import { messages } from "../../i18n/messages";

/** Guards the panel routes. The API enforces the same rule; this only improves the UX. */
export function RequireMerchant() {
  const { user, isChecking } = useAuth();
  const location = useLocation();

  if (isChecking) {
    return <LoadingState />;
  }
  if (user === null) {
    return <Navigate to="/entrar" replace state={{ from: location.pathname }} />;
  }
  if (user.establishment === null) {
    return <EmptyState>{messages.auth.merchantOnly}</EmptyState>;
  }
  return <Outlet />;
}
