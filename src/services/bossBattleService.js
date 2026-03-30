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
            const token = await auth.currentUser.getIdToken(true);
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
// BOSS BATTLE MINIGAME
// ============================================

/**
 * @typedef {{ id: string, name: string, imageUrl: string, hp: number, phase: string, accentColor: string }} Boss
 * @typedef {{ question: string, answer: string, wrongAnswers: string[] }} BossQuestionDTO
 */
/**
 * GET /api/minigames/bossbattle/bosses
 * @returns {Promise<Boss[]>}
 */
export const getBosses = async () => {
    const res = await apiClient.get('/minigames/bossbattle/bosses');
    return res.data;
};

/**
 * GET /api/minigames/bossbattle/questions
 * Generates questions on the fly via Gemini — no id field, just question/answer/wrongAnswers.
 * @returns {Promise<BossQuestionDTO[]>}
 */
export const getBossQuestions = async () => {
    const res = await apiClient.get('/minigames/bossbattle/questions');
    return res.data;
};