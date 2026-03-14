import { getAuthToken } from "./authService";

const API_URL = import.meta.env.VITE_API_URL;

export const submitFlag = async (contentId, reason, comment) => {
    const token = await getAuthToken();
    const response = await fetch(`${API_URL}/flags/submit`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ contentId, reason, comment }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit flag");
    }
};

export const getUserFlags = async () => {
    const token = await getAuthToken();
    const response = await fetch(`${API_URL}/flags/user-flags`, {
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
    });

    if (!response.ok) {
        throw new Error("Failed to fetch flagged content");
    }

    const data = await response.json();
    return data.flaggedContentIds || [];
};
