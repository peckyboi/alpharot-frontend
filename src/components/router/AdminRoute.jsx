import { useEffect } from 'react';
import { Navigate, useOutletContext } from 'react-router-dom';
import { showToast } from '@/components/Toast';
import { Loader } from '@/components/retroui/Loader';

export default function AdminRoute({ children }) {
    const { userRole, roleLoading } = useOutletContext();
    const isAdmin = userRole === 'admin';

    useEffect(() => {
        if (!roleLoading && userRole && !isAdmin) {
            showToast("You do not have permission to access this page.", "error", 3000, "access-denied");
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (roleLoading) {
        return (
            <div className="flex items-center justify-center h-screen bg-background">
                <Loader size="lg" />
            </div>
        );
    }

    if (!isAdmin) {
        return <Navigate to="/home" replace />;
    }

    return children;
}
