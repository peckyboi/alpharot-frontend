import { Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { auth } from '../../config/firebase';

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

                setIsAdmin(role === 'admin');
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
            <div className="flex items-center justify-center h-screen bg-black text-white">
                <p>Loading...</p>
            </div>
        );
    }

    if (!isAdmin) {
        return <Navigate to="/home" replace />;
    }

    return children;
}
