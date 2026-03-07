import axios from "axios";
import { getAuthToken } from "./authService";

const API_URL = `${import.meta.env.VITE_API_URL}`;

export const getCompletedCategories = async () => {
    try {
        const token = await getAuthToken();

        let data = await axios.get(`${API_URL}/me/completed-categories`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
            },
        });

        return data
    } catch (error) {
        console.error(error);
        throw error;
    }
};
