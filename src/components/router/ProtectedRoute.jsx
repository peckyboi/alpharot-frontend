import { useEffect } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import { showToast } from "@/components/Toast";

export default function ProtectedRoute({ children }) {
    const { user, roleLoading } = useOutletContext();

    useEffect(() => {
        if (!roleLoading && !user) {
            showToast("Please login to access this page.", "error", 3000, "login-required");
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (roleLoading) return null;

    if (!user) {
        return <Navigate to="/auth" replace />;
    }

    return children;
}
