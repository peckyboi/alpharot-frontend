import { Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { auth } from '../config/firebase';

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
                setIsModerator(role === 'moderator' || role === 'admin');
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
import { Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { auth } from '../config/firebase';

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
                setIsModerator(role === 'moderator' || role === 'admin');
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
