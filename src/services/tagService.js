import axios from "axios";
import { getAuthToken } from "./authService";

const API_URL = `${import.meta.env.VITE_API_URL}`;

export const getApprovedTags = async () => {
    try {
        const token = await getAuthToken();

        let data = await axios.get(`${API_URL}/tags/approved`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return data;
    } catch (error) {
        return error;
    }
};

export const getTags = async () => {
    try {
        const token = await getAuthToken();

        let data = await axios.get(`${API_URL}/tags`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return data;
    } catch (error) {
        return error;
    }
};

export const getTagsByName = async (name) => {
    try {
        const token = await getAuthToken();

        let data = await axios.get(`${API_URL}/tags/search?query=${name}`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return data;
    } catch (error) {
        return error;
    }
};

export const getTagsBytrending = async () => {
    try {
        const token = await getAuthToken();

        let data = await axios.get(`${API_URL}/tags/trending`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return data;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const getTagById = async (tagId) => {
    try {
        const token = await getAuthToken();
        let data = await axios.get(`${API_URL}/tags/${tagId}`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return data;
    } catch (error) {
        return error;
    }
};

export const approveTag = async (tagId) => {
    const token = await getAuthToken();
    const data = await axios.patch(`${API_URL}/tags/${tagId}/approve`, null, {
        headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
        },
    });
    return data;
};

export const startTagApprovalJob = async (tagId) => {
    const token = await getAuthToken();
    const response = await axios.post(`${API_URL}/tags/${tagId}/approve-job`, null, {
        headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
        },
    });
    return response;
};

export const getTagApprovalJobStatus = async (jobId) => {
    const token = await getAuthToken();
    const response = await axios.get(`${API_URL}/tags/approval-jobs/${jobId}`, {
        headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
        },
    });
    return response;
};

export const startTagCreateJob = async (payload) => {
    const token = await getAuthToken();
    const response = await axios.post(`${API_URL}/tags/create-job`, payload, {
        headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
        },
    });
    return response;
};

export const getTagCreateJobStatus = async (jobId) => {
    const token = await getAuthToken();
    const response = await axios.get(`${API_URL}/tags/creation-jobs/${jobId}`, {
        headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
        },
    });
    return response;
};
