import { auth } from '../config/firebase';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

/**
 * Assign moderator role to user by email
 */
export const assignModeratorRole = async (email) => {
    try {
        // Get current user's auth token
        const token = await auth.currentUser.getIdToken();

        const response = await fetch(`${API_BASE}/admin/assign-moderator`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to assign moderator role');
        }

        return data;

    } catch (error) {
        console.error('Error assigning moderator role:', error);
        throw error;
    }
};