import { getAuth } from "firebase/auth";

const API_URL = import.meta.env.VITE_API_URL;

// Shared tag cache across all components
export const tagCache = new Map();
const tagPendingRequests = new Map();

/**
 * Fetch tag by ID with caching and deduplication
 * Used by: AllVideosTab, FlaggedContentTab, VideoReviewPage
 */
export async function fetchTagById(tagId) {
    if (tagCache.has(tagId)) {
        return tagCache.get(tagId);
    }

    if (tagPendingRequests.has(tagId)) {
        return tagPendingRequests.get(tagId);
    }

    const request = (async () => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/tags/${tagId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const data = await response.json();
                tagCache.set(tagId, data);
                return data;
            }
            return null;
        } catch (error) {
            console.error("Error fetching tag:", error);
            return null;
        } finally {
            tagPendingRequests.delete(tagId);
        }
    })();

    tagPendingRequests.set(tagId, request);
    return request;
}
