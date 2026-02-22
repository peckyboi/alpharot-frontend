import axios from "axios";
import { getAuthToken } from "./authService";

const API_URL = `${import.meta.env.VITE_API_URL}`;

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
