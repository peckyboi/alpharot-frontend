import { auth } from '../config/firebase';
import axios from "axios";
import { getAuthToken } from "./authService";

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

/**
 * Invite someone to be a moderator (they must NOT have an account yet)
 * When they sign up with this email, they'll automatically get moderator role
 */
export const inviteModerator = async (email) => {
    try {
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

export const getAdminUsers = async (page = 0, size = 20, status = "ALL") => {
    const token = await getAuthToken();
    const response = await fetch(
        `${API_BASE}/admin/users?page=${page}&size=${size}&status=${status}`,
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
    );
    if (!response.ok) throw new Error("Failed to fetch users");
    return response.json();
};

export const toggleUserBan = async (userId, reason) => {
    const token = await getAuthToken();
    const body = reason ? { reason } : {};
    const response = await fetch(`${API_BASE}/admin/users/${userId}/toggle-ban`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to update ban status");
    }
    return response.json();
}

export const getUsers = async ({ page = 0, size = 20, status = 'ALL', query = '' } = {}) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(
            `${API_BASE}/admin/users?page=${page}&size=${size}&status=${status}&query=${encodeURIComponent(query)}`,
            {
                headers: {
                    ...(token && { Authorization: `Bearer ${token}` }),
                },
            }
        );
        return response;
    } catch (error) {
        console.error('Error fetching users:', error);
        return error;
    }
};

export const toggleBanUser = async (userId, reason) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(
            `${API_BASE}/admin/users/${userId}/toggle-ban`,
            reason ? { reason } : {},
            {
                headers: {
                    ...(token && { Authorization: `Bearer ${token}` }),
                },
            }
        );
        return response;
    } catch (error) {
        console.error('Error toggling ban:', error);
        return error;
    }
};

export const getFlagsByContent = async (status = "PENDING") => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(
            `${API_BASE}/admin/flags/by-content?status=${status}`,
            {
                headers: {
                    ...(token && { Authorization: `Bearer ${token}` }),
                },
            }
        );
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const resolveFlag = async (flagId, resolution) => {
    try {
        const token = await getAuthToken();
        let response = await axios.post(
            `${API_BASE}/admin/flags/${flagId}/resolve`,
            { resolution },
            {
                headers: {
                    ...(token && { Authorization: `Bearer ${token}` }),
                },
            }
        );
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};
