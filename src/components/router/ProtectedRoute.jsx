import { Navigate, useOutletContext } from "react-router-dom";
import { showToast } from "@/components/Toast";

export default function ProtectedRoute({ children }) {
    const { user } = useOutletContext();

    if (!user) {
        showToast("Please login to access this page.", "error", 3000, "login-required");
        return <Navigate to="/auth" replace />;
    }

    return children;
}
