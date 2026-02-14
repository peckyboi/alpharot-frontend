const API_URL = `${import.meta.env.VITE_API_URL}/users`;
export const getUserProfile = async (uid) =>{
    try{
        const response = await fetch(`${API_URL}/${uid}`)
        if(!response.ok){
            if(response.status === 404) return null;
            throw new Error("Failed to fetch user profile");
        }
        return await response.json();
    }catch(error){
        console.error("Error fetching user:",error)
    }
}

export const saveUserProfile = async(uid, profileData) =>{
    try {
        const response = await fetch(`${API_URL}/${uid}`, {
            method: "POST",
            headers: {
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