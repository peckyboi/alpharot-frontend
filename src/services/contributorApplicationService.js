import { getAuth } from "firebase/auth";

const API_URL = import.meta.env.VITE_API_URL;

const getToken = async () => {
    const auth = getAuth();
    return auth.currentUser.getIdToken();
};

const authHeaders = async () => {
    const token = await getToken();
    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
    };
};

// User-facing

export const getMyApplication = async () => {
    const response = await fetch(`${API_URL}/contributor-applications/my-application`, {
        headers: await authHeaders(),
    });
    if (!response.ok) throw new Error("Failed to fetch application");
    return response.json();
};

export const submitApplication = async (reason) => {
    const response = await fetch(`${API_URL}/contributor-applications/submit`, {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({ reason }),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit application");
    }
    return response.json();
};

// Admin-facing

export const getApplications = async ({ page, size, status }) => {
    const response = await fetch(
        `${API_URL}/admin/contributor-applications?page=${page}&size=${size}&status=${status}`,
        { headers: await authHeaders() }
    );
    if (!response.ok) throw new Error("Failed to fetch applications");
    return response.json();
};

export const approveApplication = async (applicationId) => {
    const response = await fetch(
        `${API_URL}/admin/contributor-applications/${applicationId}/approve`,
        { method: "POST", headers: await authHeaders() }
    );
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to approve application");
    }
    return response.json();
};

export const rejectApplication = async (applicationId, reason) => {
    const response = await fetch(
        `${API_URL}/admin/contributor-applications/${applicationId}/reject`,
        {
            method: "POST",
            headers: await authHeaders(),
            body: JSON.stringify({ reason }),
        }
    );
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to reject application");
    }
    return response.json();
};
