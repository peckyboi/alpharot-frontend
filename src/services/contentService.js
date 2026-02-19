import axios from "axios";

const API_URL = `${import.meta.env.VITE_API_URL}`;

export const uploadContent = async (title, s3_url, desc, tags) => {
    try {
        let payload = {
            contentName: title,
            contentDesc: desc,
            url: s3_url,
            tags,
        };
        let response = await axios.post(`${API_URL}/contents`, payload);
        return response;
    } catch (error) {
        console.log(error);
        return error;
    }
};
