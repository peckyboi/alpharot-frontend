import axios from "axios";
import { getAuthToken } from "./authService";

const API_URL = `${import.meta.env.VITE_API_URL}`;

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
 * @param {string} quizId - The quiz ID
 * @param {string[]} selectedOptionIds - Array of selected option IDs
 * @returns {Promise<{result: object|null, error: string|null}>}
 */
export const submitQuizAttempt = async (quizId, selectedOptionIds) => {
    try {
        const token = await getAuthToken();

        if (!token) {
            return { result: null, error: "Authentication required" };
        }

        const response = await axios.post(
            `${API_URL}/quizzes/${quizId}/attempts`,
            { selectedOptionIds },
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        return { result: response.data, error: null };
    } catch (error) {
        console.error("Error submitting quiz attempt:", error);
        return { result: null, error: error.response?.data?.message || "Failed to submit answer" };
    }
};
