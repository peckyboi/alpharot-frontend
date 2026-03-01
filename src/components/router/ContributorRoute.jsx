import { Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { auth } from '../../config/firebase';

export default function ContributorRoute({ children }) {
    const [loading, setLoading] = useState(true);
    const [isContributor, setIsContributor] = useState(false);

    useEffect(() => {
        const checkContributorRole = async () => {
            try {
                const user = auth.currentUser;

                if (!user) {
                    setIsContributor(false);
                    setLoading(false);
                    return;
                }

                const tokenResult = await user.getIdTokenResult(true); // Force refresh to get updated claims
                const role = tokenResult.claims.role || 'user';
                console.log(tokenResult.claims.role);
                
                // Allow both contributors and admins to access
                setIsContributor(role.toUpperCase() === 'CONTRIBUTOR' || role.toUpperCase() === 'ADMIN');
                setLoading(false);
            } catch (error) {
                console.error('Error checking contributor role:', error);
                setIsContributor(false);
                setLoading(false);
            }
        };

        checkContributorRole();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center w-screen h-screen bg-black text-white">
                <p>Loading...</p>
            </div>
        );
    }

    if (!isContributor) {
        return <h1>Apply for contributor please</h1>
    }

    return children;
}
