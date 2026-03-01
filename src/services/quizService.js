import axios from "axios";
import { getAuthToken } from "./authService";
import { auth } from "../config/firebase";

const API_URL = `${import.meta.env.VITE_API_URL}`;

/**
 * Helper function to get auth headers
 */
const getAuthHeaders = async () => {
    try {
        const user = auth.currentUser;
        if (user) {
            const idToken = await user.getIdToken();
            return {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
            };
        }
        return {
            'Content-Type': 'application/json',
        }
    } catch (error) {
        console.log("Error getting auth headers:", error);
        return {
            'Content-Type': 'application/json',
        };
    }
}

// ============================================
// USER QUIZ FUNCTIONS
// ============================================

/**
 * Get user's quiz progress for a category
 * @param {string} category - The quiz category
 * @returns {Promise<{progress: {category: string, percentCompleted: number}|null, error: string|null}>}
 */
export const getCategoryProgress = async (category) => {
    try {
        const token = await getAuthToken();

        if (!token) {
            return { progress: null, error: "Authentication required" };
        }

        const response = await axios.get(`${API_URL}/me/quiz-progress/${encodeURIComponent(category)}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        return { progress: response.data, error: null };
    } catch (error) {
        console.error("Error fetching category progress:", error);
        return { progress: null, error: error.response?.data?.error || "Failed to fetch progress" };
    }
};

/**
 * Fetch a random quiz by category
 * @param {string} category - The quiz category (e.g., "Slang")
 * @returns {Promise<{quiz: object|null, error: string|null}>}
 */
export const getRandomQuizByCategory = async (category) => {
    try {
        const token = await getAuthToken();

        if (!token) {
            return { quiz: null, error: "Authentication required" };
        }

        const response = await axios.get(`${API_URL}/quizzes/random`, {
            params: { category },
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        return { quiz: response.data.quiz, error: null };
    } catch (error) {
        if (error.response?.status === 404) {
            return { quiz: null, error: null }; // No quiz found (not an error)
        }
        console.error("Error fetching quiz:", error);
        return { quiz: null, error: error.response?.data?.message || "Failed to fetch quiz" };
    }
};

/**
 * Submit quiz attempt
 * @param {string} quizId - The quiz ID (required)
 * @param {string[]} selectedOptionIds - Array of selected option IDs (required, non-empty)
 * @param {string} [timestamp] - ISO timestamp string (optional, defaults to now)
 * @returns {Promise<{result: QuizAttemptResponse|null, error: string|null}>}
 *
 * @typedef {Object} QuizAttemptResponse
 * @property {boolean} isCorrect - Whether the answer was fully correct
 * @property {string} message - Feedback message
 * @property {OptionFeedback[]} feedback - Per-option feedback
 *
 * @typedef {Object} OptionFeedback
 * @property {string} id - Option ID
 * @property {string} text - Option text
 * @property {boolean} correct - Whether this option is correct
 * @property {string} justification - Explanation for this option
 * @property {boolean} wasSelected - Whether user selected this option
 */
export const submitQuizAttempt = async (quizId, selectedOptionIds, timestamp) => {
    // Validation
    if (!quizId || typeof quizId !== "string") {
        return { result: null, error: "Quiz ID is required" };
    }

    if (!Array.isArray(selectedOptionIds) || selectedOptionIds.length === 0) {
        return { result: null, error: "At least one option must be selected" };
    }

    // Validate all IDs are strings
    if (!selectedOptionIds.every(id => typeof id === "string")) {
        return { result: null, error: "Invalid option IDs" };
    }

    try {
        const token = await getAuthToken();

        if (!token) {
            return { result: null, error: "Authentication required" };
        }

        const response = await axios.post(
            `${API_URL}/quizzes/${quizId}/attempts`,
            {
                selectedOptionIds,
                timestamp: timestamp || new Date().toISOString()
            },
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        return { result: response.data, error: null };
    } catch (error) {
        console.error("Error submitting quiz attempt:", error);

        // Handle specific error cases
        if (error.response?.status === 401) {
            return { result: null, error: "Session expired. Please log in again." };
        }
        if (error.response?.status === 404) {
            return { result: null, error: "Quiz not found" };
        }

        return {
            result: null,
            error: error.response?.data?.error || error.response?.data?.message || "Failed to submit answer"
        };
    }
};

// ============================================
// ADMIN QUIZ MANAGEMENT FUNCTIONS
// ============================================

/**
 * Get all quizzes (admin only)
 * GET /api/quizzes?page=0&size=10
 * @param {number} page - Page number (default: 0)
 * @param {number} size - Page size (default: 10)
 * @returns {Promise<Object>} Paginated quiz response
 */
export const getAllQuizzes = async (page = 0, size = 10) => {
    try {
        const headers = await getAuthHeaders();

        const response = await fetch(`${API_URL}/quizzes?page=${page}&size=${size}`, {
            method: 'GET',
            headers,
        });

        if (!response.ok) {
            throw new Error('Failed to fetch quizzes');
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Get all quizzes error:', error);
        throw error;
    }
};

/**
 * Get all quizzes by category (admin only)
 * GET /api/quizzes/category/{category}?page=0&size=10
 * @param {string} category - The quiz category
 * @param {number} page - Page number (default: 0)
 * @param {number} size - Page size (default: 10)
 * @returns {Promise<Object>} Paginated quiz response for that category
 */
export const getQuizzesByCategory = async (category, page = 0, size = 10) => {
    try {
        const headers = await getAuthHeaders();

        const response = await fetch(`${API_URL}/quizzes/category/${encodeURIComponent(category)}?page=${page}&size=${size}`, {
            method: 'GET',
            headers,
        });

        if (!response.ok) {
            throw new Error('Failed to fetch quizzes by category');
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Get quizzes by category error:', error);
        throw error;
    }
};

/**
 * Get quiz by ID (admin only)
 * GET /api/quizzes/{quizId}
 * @param {string} quizId - The quiz ID
 * @returns {Promise<Object>} Quiz object
 */
export const getQuizById = async (quizId) => {
    try {
        const headers = await getAuthHeaders();

        const response = await fetch(`${API_URL}/quizzes/${quizId}`, {
            method: "GET",
            headers,
        });

        if (!response.ok) {
            throw new Error("Failed to fetch quiz");
        }

        const data = await response.json();
        return data.quiz;
    } catch (error) {
        console.error("Get quiz by ID error:", error);
        throw error;
    }
}

/**
 * Generate quizzes using AI (admin only)
 * POST /api/quizzes/generate
 * @param {string} category - Quiz category
 * @param {number} numberOfQuestions - Number of questions to generate
 * @returns {Promise<Array>} Array of generated quiz objects
 */
export const generateQuizzes = async (category, numberOfQuestions) => {
    try {
        const headers = await getAuthHeaders();

        const response = await fetch(`${API_URL}/quizzes/generate`, {
            method: "POST",
            headers,
            body: JSON.stringify({
                category,
                numberOfQuestions,
            }),
        });

        if (!response.ok) {
            throw new Error("Failed to generate quizzes");
        }

        const data = await response.json();
        return data.quizzes;
    } catch (error) {
        console.error("Generate quizzes error:", error);
        throw error;
    }
}

/**
 * Delete a quiz (admin only)
 * DELETE /api/quizzes/{quizId}
 * @param {string} quizId - The quiz ID
 * @returns {Promise<Object>} Deletion result
 */
export const deleteQuiz  = async (quizId) => {
    try {
        const headers = await getAuthHeaders();

        const response = await fetch(`${API_URL}/quizzes/${quizId}`, {
            method: "DELETE",
            headers,
        });

        if (!response.ok) {
            throw new Error("Failed to delete quiz");
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Delete quiz error:", error);
        throw error;
    }
}
