import { auth } from '../config/firebase';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

/**
 * Invite someone to be a moderator (they must NOT have an account yet)
 * When they sign up with this email, they'll automatically get moderator role
 */
export const inviteModerator = async (email) => {
    try {
        // Get current user's auth token
        const token = await auth.currentUser.getIdToken();

        const response = await fetch(`${API_BASE}/admin/invite-moderator`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to send moderator invitation');
        }

        return data;

    } catch (error) {
        console.error('Error sending moderator invitation:', error);
        throw error;
    }
};
