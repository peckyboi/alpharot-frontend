import { useEffect } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import { showToast } from "@/components/Toast";

const ROLE_REDIRECTS = {
    admin: "/admin",
    moderator: "/video-review",
};

export default function UserRoute({ children }) {
    const { userRole, roleLoading } = useOutletContext();
    const redirect = ROLE_REDIRECTS[userRole];

    useEffect(() => {
        if (!roleLoading && redirect) {
            showToast("This page is not accessible for your account type.", "error", 3000, "user-only");
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (roleLoading) return null;

    if (redirect) {
        return <Navigate to={redirect} replace />;
    }

    return children;
}
