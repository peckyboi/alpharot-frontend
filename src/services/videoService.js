import axios from "axios";
import { getAuthToken } from "./authService";

const API_URL = `${import.meta.env.VITE_API_URL}`;

export const uploadVideo = async (file) => {
    try {
        const token = await getAuthToken();
        const formData = new FormData();
        formData.append("file", file);

        let response = await axios.post(`${API_URL}/video/upload`, formData, {
            headers: {
                "Content-Type": "multipart/form-data",
                ...(token && { Authorization: `Bearer ${token}` })
            },
        });
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const checkJobStatus = async (jobId) => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(`${API_URL}/video/jobs/${jobId}`, {
            headers: {
                ...(token && { Authorization: `Bearer ${token}` })
            }
        });
        
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const checkCircultBreakerStatus = async () => {
    try {
        const token = await getAuthToken();
        let response = await axios.get(
            `${API_URL}/video/circuit-breaker/status`,
            {
                headers: {
                    ...(token && { Authorization: `Bearer ${token}` })
                }
            }
        );

        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const openCircuitBreaker = async (reason) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(
            `${API_URL}/video/circuit-breaker/open`,
            null,
            {
                params: { reason },
                headers: {
                    ...(token && { Authorization: `Bearer ${token}` })
                }
            }
        );
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const closeCircuitBreaker = async (reason) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(
            `${API_URL}/video/circuit-breaker/close`,
            null,
            {
                params: { reason },
                headers: {
                    ...(token && { Authorization: `Bearer ${token}` })
                }
            }
        );
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const resetCircuitBreaker = async () => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(
            `${API_URL}/video/circuit-breaker/reset`,
            {},
            {
                headers: {
                    "Content-Type": "application/json",
                    ...(token && { Authorization: `Bearer ${token}` })
                }
            }
        );
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};
