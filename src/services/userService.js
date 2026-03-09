import {getAuth} from "firebase/auth";

const API_URL = `${import.meta.env.VITE_API_URL}`;
export const getUserProfile = async (uid) => {
    const auth = getAuth();
    const user = auth.currentUser;
    if(!user) throw new Error("User not authenticated");

    const token = await auth.currentUser.getIdToken(); // Get the user token

    const response = await fetch(`${API_URL}/users/${uid}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`, // Present the badge to the server
            'Content-Type': 'application/json'
        }
    });

    if (!response.ok) throw new Error("Failed to fetch profile");
    return response.json();
};

export const saveUserProfile = async(uid, profileData) =>{
    const auth = getAuth();
    const user = auth.currentUser;

    if(!user) throw new Error("User not authenticated");

    const token = await auth.currentUser.getIdToken(); // Get the user token

    try {
        const response = await fetch(`${API_URL}/users/${uid}`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(profileData),
        });
        if (!response.ok) {
            throw new Error("Failed to save profile");
        }
        return await response.text();
    } catch (error) {
        console.error("Error saving user:", error);
        throw error;
    }
}

export const getUserBadges = async(uid) =>{
    const auth = getAuth();
    const user = auth.currentUser;

    if(!user) throw new Error("User not authenticated");
    const token = await auth.currentUser.getIdToken();

    try {
        const response = await fetch(`${API_URL}/me/badges`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json",
            }
        });

        if (!response.ok) {
            throw new Error("Failed to fetch badges");
        }

        return response.json();
    } catch (error) {
        console.error("Error fetching badges:", error);
        throw error;
    }
}