import { Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { auth } from '../../config/firebase';
import { showToast } from '@/components/Toast';
import { Loader } from '@/components/retroui/Loader';

export default function AdminRoute({ children }) {
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        const checkAdminRole = async () => {
            try {
                const user = auth.currentUser;

                if (!user) {
                    setIsAdmin(false);
                    setLoading(false);
                    return;
                }

                const tokenResult = await user.getIdTokenResult(true); // Force refresh to get updated claims
                const role = tokenResult.claims.role || 'user';

                const isAdminRole = role === 'admin';
                if (!isAdminRole) {
                    showToast("You do not have permission to access this page.", "error", 3000, "access-denied");
                }
                setIsAdmin(isAdminRole);
                setLoading(false);
            } catch (error) {
                console.error('Error checking admin role:', error);
                setIsAdmin(false);
                setLoading(false);
            }
        };

        checkAdminRole();
    }, []);

    if (loading) {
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
