import { useState, useCallback } from "react";
import { getAuth } from "firebase/auth";
import { showToast } from "../components/Toast";

const API_URL = import.meta.env.VITE_API_URL;

/**
 * Hook for managing video tags (add/remove)
 * Handles API calls and loading states
 * 
 * @param {string} videoId - Video ID
 * @param {array} initialTagIds - Initial tag IDs
 * @param {function} onSuccess - Success callback
 * @returns {object} Tag management functions and state
 */
export function useVideoTagManagement(videoId, initialTagIds = [], onSuccess) {
    const [removingTag, setRemovingTag] = useState(null);
    const [addingTag, setAddingTag] = useState(false);
    const [showTagSelector, setShowTagSelector] = useState(false);
    const [tagSearchQuery, setTagSearchQuery] = useState("");

    const handleRemoveTag = useCallback(async (tagId) => {
        if (!videoId) return;

        setRemovingTag(tagId);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/contents/${videoId}/tags/${tagId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (response.ok) {
                showToast("Tag removed successfully", "success");
                if (onSuccess) onSuccess();
            } else {
                const error = await response.text();
                showToast(error || "Failed to remove tag", "error");
            }
        } catch (error) {
            console.error("Error removing tag:", error);
            showToast("Failed to remove tag", "error");
        } finally {
            setRemovingTag(null);
        }
    }, [videoId, onSuccess]);

    const handleAddTag = useCallback(async (tagId) => {
        if (!videoId) return;

        setAddingTag(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${videoId}/tags`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ tagId }),
            });

            if (response.ok) {
                showToast("Tag added successfully", "success");
                setShowTagSelector(false);
                setTagSearchQuery("");
                if (onSuccess) onSuccess();
            } else {
                const error = await response.text();
                showToast(error || "Failed to add tag", "error");
            }
        } catch (error) {
            console.error("Error adding tag:", error);
            showToast("Failed to add tag", "error");
        } finally {
            setAddingTag(false);
        }
    }, [videoId, onSuccess]);

    return {
        handleRemoveTag,
        handleAddTag,
        removingTag,
        addingTag,
        showTagSelector,
        setShowTagSelector,
        tagSearchQuery,
        setTagSearchQuery,
    };
}
