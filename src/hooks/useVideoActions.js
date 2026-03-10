import { useState, useCallback } from "react";
import { getAuth } from "firebase/auth";
import { showToast } from "../components/Toast";

const API_URL = import.meta.env.VITE_API_URL;

/**
 * Hook for video moderation actions (delete, restore, approve, reject, hard delete)
 * Handles API calls and loading states
 * 
 * @param {string} videoId - Video ID
 * @param {function} onSuccess - Success callback
 * @returns {object} Action handlers and loading states
 */
export function useVideoActions(videoId, onSuccess) {
    const [deleting, setDeleting] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [hardDeleting, setHardDeleting] = useState(false);
    const [approving, setApproving] = useState(false);
    const [rejecting, setRejecting] = useState(false);

    const handleDelete = useCallback(async () => {
        if (!videoId) return;

        setDeleting(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${videoId}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                showToast("Video deleted successfully", "success");
                if (onSuccess) onSuccess();
            } else {
                const error = await response.text();
                showToast(error || "Failed to delete video", "error");
            }
        } catch (error) {
            console.error("Error deleting video:", error);
            showToast("Failed to delete video", "error");
        } finally {
            setDeleting(false);
        }
    }, [videoId, onSuccess]);

    const handleRestore = useCallback(async () => {
        if (!videoId) return;

        setRestoring(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${videoId}/restore`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                showToast("Video restored successfully", "success");
                if (onSuccess) onSuccess();
            } else {
                const error = await response.text();
                showToast(error || "Failed to restore video", "error");
            }
        } catch (error) {
            console.error("Error restoring video:", error);
            showToast("Failed to restore video", "error");
        } finally {
            setRestoring(false);
        }
    }, [videoId, onSuccess]);

    const handleHardDelete = useCallback(async () => {
        if (!videoId) return;

        setHardDeleting(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/admin/${videoId}/hard-delete`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                showToast("Video permanently deleted", "success");
                if (onSuccess) onSuccess();
            } else {
                const error = await response.text();
                showToast(error || "Failed to permanently delete video", "error");
            }
        } catch (error) {
            console.error("Error permanently deleting video:", error);
            showToast("Failed to permanently delete video", "error");
        } finally {
            setHardDeleting(false);
        }
    }, [videoId, onSuccess]);

    const handleApprove = useCallback(async () => {
        if (!videoId) return;

        setApproving(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${videoId}/approve`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                showToast("Video approved", "success");
                if (onSuccess) onSuccess();
            } else {
                const error = await response.text();
                showToast(error || "Failed to approve video", "error");
            }
        } catch (error) {
            console.error("Error approving video:", error);
            showToast("Failed to approve video", "error");
        } finally {
            setApproving(false);
        }
    }, [videoId, onSuccess]);

    const handleReject = useCallback(async (reason = "") => {
        if (!videoId) return;

        setRejecting(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${videoId}/deny`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ reason }),
            });

            if (response.ok) {
                showToast("Video rejected", "success");
                if (onSuccess) onSuccess();
            } else {
                const error = await response.text();
                showToast(error || "Failed to reject video", "error");
            }
        } catch (error) {
            console.error("Error rejecting video:", error);
            showToast("Failed to reject video", "error");
        } finally {
            setRejecting(false);
        }
    }, [videoId, onSuccess]);

    return {
        handleDelete,
        handleRestore,
        handleHardDelete,
        handleApprove,
        handleReject,
        deleting,
        restoring,
        hardDeleting,
        approving,
        rejecting,
    };
}
