import axios from "axios";
import { getAuthToken } from "./authService";

const API_URL = `${import.meta.env.VITE_API_URL}`;

export const uploadContent = async (title, s3_url, desc, tags) => {
    try {
        const token = await getAuthToken();
        
        let payload = {
            contentName: title,
            contentDesc: desc,
            url: s3_url,
            tags,
        };
        
        let response = await axios.post(`${API_URL}/contents`, payload, {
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
