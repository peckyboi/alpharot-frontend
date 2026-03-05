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
