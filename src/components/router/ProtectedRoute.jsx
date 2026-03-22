import { useEffect } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import { toast } from "sonner";

export default function ProtectedRoute({ children }) {
    const { user, roleLoading } = useOutletContext();

    useEffect(() => {
        if (!roleLoading && !user) {
            toast.error("Please log in to access this page.");
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (roleLoading) return null;

    if (!user) {
        return <Navigate to="/auth" replace />;
    }

    return children;
}
