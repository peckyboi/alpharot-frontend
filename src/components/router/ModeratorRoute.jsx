import { useEffect } from 'react';
import { Navigate, useOutletContext } from 'react-router-dom';
import { toast } from 'sonner';

export default function ModeratorRoute({ children }) {
    const { userRole, roleLoading } = useOutletContext();
    const isModerator = userRole === 'moderator' || userRole === 'admin';

    useEffect(() => {
        if (!roleLoading && userRole && !isModerator) {
            toast.error("You don't have permission to access this page.");
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (roleLoading) {
        return (
            <div className="flex items-center justify-center h-screen bg-background">
                <p className="text-muted-foreground">Loading...</p>
            </div>
        );
    }

    if (!isModerator) {
        return <Navigate to="/home" replace />;
    }

    return children;
}
