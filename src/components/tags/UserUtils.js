import { getAuth } from "firebase/auth";

const API_URL = import.meta.env.VITE_API_URL;

// Shared user cache across all components
export const userCache = new Map();
const userPendingRequests = new Map();

/**
 * Fetch user by ID with caching and deduplication
 * Used by: VideoReviewPage, future components
 */
export async function fetchUserById(userId) {
    if (userCache.has(userId)) {
        return userCache.get(userId);
    }

    if (userPendingRequests.has(userId)) {
        return userPendingRequests.get(userId);
    }

    const request = (async () => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/users/${userId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const data = await response.json();
                userCache.set(userId, data);
                return data;
            }
            return null;
        } catch (error) {
            console.error("Error fetching user:", error);
            return null;
        } finally {
            userPendingRequests.delete(userId);
        }
    })();

    userPendingRequests.set(userId, request);
    return request;
}
