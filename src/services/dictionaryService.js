import axios from 'axios';
import { auth } from '../config/firebase';

const API_BASE = import.meta.env.VITE_API_URL;

const apiClient = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
    },
});

apiClient.interceptors.request.use(
    async (config) => {
        if (auth.currentUser) {
            const token = await auth.currentUser.getIdToken(true); // force refresh for latest claims
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        if (status === 401 || status === 403) {
            throw new Error(`Not authorized (${status}). Please log out and log back in.`);
        }
        const message = error.response?.data || error.message || `Request failed (${status})`;
        throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
    }
);

// ============================================
// PUBLIC / USER-FACING
// ============================================

export const getApprovedDictionaryTags = async () => {
    const res = await apiClient.get('/tags/approved');
    return res.data;
};

export const getTagDictionaryEntry = async (tagId) => {
    const res = await apiClient.get(`/tags/${tagId}/dictionary`);
    return res.data;
};

export const submitSuggestedDefinition = async (tagId, definition) => {
    const res = await apiClient.post(`/tags/${tagId}/suggested-definitions`, { definition });
    return res.data;
};

export const submitTagExample = async (tagId, example) => {
    const res = await apiClient.post(`/tags/${tagId}/examples`, { example });
    return res.data;
};

// ============================================
// MODERATION / ADMIN
// ============================================

export const getDictionarySummary = async () => {
    const res = await apiClient.get('/tags/dictionary-summary');
    return res.data;
};

export const getSuggestedDefinitions = async (
    tagId,
    status = 'pending',
    page = 0,
    size = 10
) => {
    const res = await apiClient.get(`/tags/${tagId}/suggested-definitions`, {
        params: { status, page, size },
    });
    return res.data;
};

export const reviewDefinition = async (tagId, definitionId, isApprove) => {
    const res = await apiClient.patch(
        `/tags/${tagId}/suggested-definitions/${definitionId}/review`,
        { isApproved: isApprove }
    );
    return res.data;
};

export const getExamples = async (
    tagId,
    status = 'pending',
    page = 0,
    size = 10
) => {
    const res = await apiClient.get(`/tags/${tagId}/examples`, {
        params: { status, page, size },
    });
    return res.data;
};

export const reviewExample = async (tagId, exampleId, isApprove) => {
    const res = await apiClient.patch(
        `/tags/${tagId}/examples/${exampleId}/review`,
        { isApproved: isApprove }
    );
    return res.data;
};
