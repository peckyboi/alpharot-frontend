import axios from "axios";
import { auth } from "../config/firebase";

const API_URL = `${import.meta.env.VITE_API_URL}`;

/**
 * Helper function to get auth headers (mirrors quizService pattern)
 */
const getAuthHeaders = async () => {
    try {
        const user = auth.currentUser;
        if (user) {
            const idToken = await user.getIdToken(true); // force refresh to get latest claims
            return {
                "Content-Type": "application/json",
                Authorization: `Bearer ${idToken}`,
            };
        }
        return { "Content-Type": "application/json" };
    } catch (error) {
        console.error("Error getting auth headers:", error);
        return { "Content-Type": "application/json" };
    }
};

// ============================================
// SUMMARY
// ============================================

/**
 * Get definition + example counts for all tags in one call
 * GET /api/tags/dictionary-summary
 * @returns {Promise<Array<{
 *   tagId: string,
 *   tagName: string,
 *   currentDefinition: string,
 *   definitionCount: { total, approved, rejected, pending },
 *   exampleCount:    { total, approved, rejected, pending }
 * }>>}
 */
export const getDictionarySummary = async () => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.get(`${API_URL}/tags/dictionary-summary`, { headers });
        return response.data;
    } catch (error) {
        console.error("Get dictionary summary error:", error);
        throw error;
    }
};

// ============================================
// DEFINITIONS
// ============================================

/**
 * Get suggested definitions for a tag by status
 * GET /api/tags/{tagId}/suggested-definitions?status=pending|approved|rejected|all&page=0&size=10
 * @param {string} tagId
 * @param {string} status - "pending" | "approved" | "rejected" | "all"
 * @param {number} page
 * @param {number} size
 * @returns {Promise<{ definitions, currentPage, pageSize, totalDefinitions, totalPages, hasNext, hasPrevious }>}
 */
export const getSuggestedDefinitions = async (tagId, status = "pending", page = 0, size = 10) => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.get(
            `${API_URL}/tags/${tagId}/suggested-definitions`,
            { headers, params: { status, page, size } },
        );
        return response.data;
    } catch (error) {
        console.error("Get suggested definitions error:", error);
        throw error;
    }
};

/**
 * Review (approve or reject) a suggested definition
 * PATCH /api/tags/{tagId}/suggested-definitions/{definitionId}/review
 * @param {string} tagId
 * @param {string} definitionId
 * @param {boolean} isApprove
 * @returns {Promise<Object>}
 */
export const reviewDefinition = async (tagId, definitionId, isApprove) => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.patch(
            `${API_URL}/tags/${tagId}/suggested-definitions/${definitionId}/review`,
            { isApproved: isApprove },
            { headers },
        );
        return response.data;
    } catch (error) {
        console.error("Review definition error:", error);
        throw error;
    }
};

// ============================================
// EXAMPLES
// ============================================

/**
 * Get examples for a tag by status
 * GET /api/tags/{tagId}/examples?status=pending|approved|rejected|all&page=0&size=10
 * @param {string} tagId
 * @param {string} status - "pending" | "approved" | "rejected" | "all"
 * @param {number} page
 * @param {number} size
 * @returns {Promise<{ examples, currentPage, pageSize, totalExamples, totalPages, hasNext, hasPrevious }>}
 */
export const getExamples = async (tagId, status = "pending", page = 0, size = 10) => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.get(
            `${API_URL}/tags/${tagId}/examples`,
            { headers, params: { status, page, size } },
        );
        return response.data;
    } catch (error) {
        console.error("Get examples error:", error);
        throw error;
    }
};

/**
 * Review (approve or reject) an example
 * PATCH /api/tags/{tagId}/examples/{exampleId}/review
 * @param {string} tagId
 * @param {string} exampleId
 * @param {boolean} isApprove
 * @returns {Promise<Object>}
 */
export const reviewExample = async (tagId, exampleId, isApprove) => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.patch(
            `${API_URL}/tags/${tagId}/examples/${exampleId}/review`,
            { isApproved: isApprove },
            { headers },
        );
        return response.data;
    } catch (error) {
        console.error("Review example error:", error);
        throw error;
    }
};