import axios from "axios";
import { getAuthToken } from "./authService";

const API_URL = `${import.meta.env.VITE_API_URL}`;

export const uploadContent = async (title, s3_url, desc, tags, hls_url) => {
    try {
        const token = await getAuthToken();

        let payload = {
            contentName: title,
            contentDesc: desc,
            url: s3_url,
            tags,
            hlsUrl: hls_url,
        };

        let response = await axios.post(`${API_URL}/contents`, payload, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const getContents = async () => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(`${API_URL}/contents`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });

        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const getApprovedContents = async () => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(`${API_URL}/contents/approved`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const getContentByTag = async (tagId) => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(`${API_URL}/contents/tag/${tagId}`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });

        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};


export const getPendingContents = async () => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(`${API_URL}/contents/pending`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const getAIContents = async () => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(`${API_URL}/contents/ai`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const getAllContents = async () => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(`${API_URL}/admin/all-contents`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const getContentById = async (contentId) => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(`${API_URL}/contents/${contentId}`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const approveContent = async (contentId) => {
    try {
        const token = await getAuthToken();
        let response = await axios.patch(
            `${API_URL}/contents/${contentId}/approve`,
            {},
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

export const rejectContent = async (contentId, reason) => {
    try {
        const token = await getAuthToken();
        let response = await axios.patch(
            `${API_URL}/contents/${contentId}/reject`,
            { reason },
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

export const unmarkAsAI = async (contentId) => {
    try {
        const token = await getAuthToken();
        let response = await axios.patch(
            `${API_URL}/contents/${contentId}/unmark-ai`,
            {},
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

export const deleteContent = async (contentId, reason) => {
    try {
        const token = await getAuthToken();
        let response = await axios.delete(`${API_URL}/contents/${contentId}`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
            data: reason ? { reason } : undefined,
        });
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const restoreContent = async (contentId) => {
    try {
        const token = await getAuthToken();
        let response = await axios.patch(
            `${API_URL}/contents/${contentId}/restore`,
            {},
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

export const hardDeleteContent = async (contentId) => {
    try {
        const token = await getAuthToken();
        let response = await axios.delete(
            `${API_URL}/admin/${contentId}/hard-delete`,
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

export const addTagToContent = async (contentId, tagId) => {
    try {
        const token = await getAuthToken();
        let response = await axios.patch(
            `${API_URL}/contents/${contentId}/tags`,
            { tagId },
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

export const removeTagFromContent = async (contentId, tagId) => {
    try {
        const token = await getAuthToken();
        let response = await axios.delete(
            `${API_URL}/contents/${contentId}/tags/${tagId}`,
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

export const getUserContents = async(userId) => {
    try{
        const token = await getAuthToken()
        return await axios.get(`${API_URL}/contents/user/${userId}`, {
            headers: {
                ...(token && {Authorization: `Bearer ${token}`}),
            },
        });
    }catch (error) {
        console.log(error);
        throw error; //thrown since error is caught in frontend
    }
}

export const deleteContentHard = async(contentId) => {
    try{
        const token = await getAuthToken();
        return await axios.delete(`${API_URL}/contents/${contentId}/hard`, {
            headers: {
                ...(token && {Authorization: `Bearer ${token}`}),
            },
        });
    }catch (error) {
        console.log(error);
        throw error; //thrown since error is caught in frontend
    }
}

export const updateContent = async (contentId, payload) => {
    try {
        const token = await getAuthToken();
        return await axios.put(`${API_URL}/contents/${contentId}`, payload, {
            headers: {
                "Content-Type": "application/json",
                ...(token && {Authorization: `Bearer ${token}`}),
            },
        });
    } catch (error) {
        console.log(error);
        throw error;
    }
};