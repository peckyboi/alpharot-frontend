import axios from "axios";

const API_URL = `${import.meta.env.VITE_API_URL}`;

export const uploadVideo = async (file) => {
    try {
        const formData = new FormData();
        formData.append("file", file);

        let response = await axios.post(`${API_URL}/video/upload`, formData, {
            headers: {
                "Content-Type": "multipart/form-data",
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
        let response = await axios.get(`${API_URL}/video/jobs/${jobId}`);

        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};

export const checkCircultBreakerStatus = async () => {
    try {
        let response = await axios.get(
            `${API_URL}/video/circuit-breaker/status`,
        );

        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};
