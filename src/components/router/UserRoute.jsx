import { useEffect, useState } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import { showToast } from "@/components/Toast";

const ROLE_REDIRECTS = {
    admin: "/admin",
    moderator: "/video-review",
};

export default function UserRoute({ children }) {
    const { userRole } = useOutletContext();
    const [doRedirect, setDoRedirect] = useState(false);

    const redirect = ROLE_REDIRECTS[userRole];

    useEffect(() => {
        if (redirect) {
            showToast("This page is not accessible for your account type.", "error", 3000, "user-only");
            setDoRedirect(true);
        }
    }, [redirect]);

    if (doRedirect) {
        return <Navigate to={redirect} replace />;
    }

    return children;
}
