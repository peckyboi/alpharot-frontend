import axios from "axios";

const API_URL = `${import.meta.env.VITE_API_URL}`;

export const getTags = async () => {
    try {
        let data = await axios.get(`${API_URL}/api/tags`);
        return data;
    } catch (error) {
        return error;
    }
}

export const getTagsByName = async(name) => {
        try {
        let data = await axios.get(`${API_URL}/tags/search?query=${name}`);
        return data;
    } catch (error) {
        return error;
    }
}