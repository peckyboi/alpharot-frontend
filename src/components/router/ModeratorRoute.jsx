import { Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { auth } from '../../config/firebase';
import { showToast } from '@/components/Toast';

export default function ModeratorRoute({ children }) {
    const [loading, setLoading] = useState(true);
    const [isModerator, setIsModerator] = useState(false);

    useEffect(() => {
        const checkModeratorRole = async () => {
            try {
                const user = auth.currentUser;

                if (!user) {
                    setIsModerator(false);
                    setLoading(false);
                    return;
                }

                const tokenResult = await user.getIdTokenResult();
                const role = tokenResult.claims.role || 'user';

                // Allow both moderators and admins
                const isModeratorRole = role === 'moderator' || role === 'admin';
                if (!isModeratorRole) {
                    showToast("You do not have permission to access this page.", "error", 3000, "access-denied");
                }
                setIsModerator(isModeratorRole);
                setLoading(false);
            } catch (error) {
                console.error('Error checking moderator role:', error);
                setIsModerator(false);
                setLoading(false);
            }
        };

        checkModeratorRole();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-black text-white">
                <p>Loading...</p>
            </div>
        );
    }

    if (!isModerator) {
        return <Navigate to="/home" replace />;
    }

    return children;
}
