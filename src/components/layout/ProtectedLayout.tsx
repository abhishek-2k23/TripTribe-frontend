import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import useAuthStore from "../../store/useAuthStore";
import { api, errorMessage } from "../../services/api";
import { apiRoutes } from "@/contract";
import Home from "../../page/Home";
import { Spinner } from "../ui/spinner";

export default function ProtectedLayout() {
  const location = useLocation();
  const status = useAuthStore((s) => s.status);
  const setBackendUser = useAuthStore((s) => s.setBackendUser);

  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (status !== "signedIn") return;
    let cancelled = false;

    // Refresh the signed-in user. A 401 here signs out (services/api), which redirects below.
    api
      .call(apiRoutes.users.sync)
      .then((res) => {
        if (!cancelled) setBackendUser(res.data);
      })
      .catch((error: unknown) => {
        console.error("Sync failed:", errorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, setBackendUser]);

  if (status === "signedOut") {
    return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return <Home />;
}
