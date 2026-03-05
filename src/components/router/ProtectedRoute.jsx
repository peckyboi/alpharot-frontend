import { Navigate, useOutletContext } from "react-router-dom";

export default function ProtectedRoute({ children }) {
    const { user } = useOutletContext();

    if (!user) {
        return <Navigate to="/auth" replace />;
    }

    return children;
}
