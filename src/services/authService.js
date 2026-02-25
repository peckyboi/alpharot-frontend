import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    signOut,
    sendEmailVerification,
} from "firebase/auth";
import { auth } from "../config/firebase";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

// the accounts created before 25 feb were registered before email verification was implemented
const EMAIL_VERIFICATION_CUTOFF = new Date("2026-02-25T00:00:00Z").getTime();

const requiresEmailVerification = (user) => {
    const isEmailProvider = user.providerData.some((p) => p.providerId === "password");
    if (!isEmailProvider || user.emailVerified) return false;
    const createdAt = new Date(user.metadata.creationTime).getTime();
    return createdAt >= EMAIL_VERIFICATION_CUTOFF;
};

export const signUpWithEmail = async (email, password) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Send verification email and get token in parallel to minimise delay
        const [idToken] = await Promise.all([
            user.getIdToken(),
            sendEmailVerification(user),
        ]);

        const response = await fetch(`${API_URL}/auth/verify`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ idToken }),
        });

        if (!response.ok) {
            throw new Error("Failed to verify user with backend");
        }

        const data = await response.json();

        return { user, backendUser: data.user, emailVerificationSent: true };
    } catch (error) {
        console.error("Sign up error:", error);
        throw error;
    }
};

export const signInWithEmail = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        if (requiresEmailVerification(user)) {
            const error = new Error("Email not verified");
            error.isEmailNotVerified = true;
            throw error;
        }

        const idToken = await user.getIdToken();

        const response = await fetch(`${API_URL}/auth/verify`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ idToken }),
        });

        const data = await response.json();

        // Check if user is banned
        if (response.status === 403 && data.message === "BANNED") {
            // Sign out the user immediately
            await signOut(auth);

            const error = new Error("User is banned");
            error.isBanned = true;
            error.banReason = data.banReason || "No reason provided";
            throw error;
        }

        if (!response.ok) {
            throw new Error("Failed to verify user with backend");
        }

        return { user, backendUser: data.user };
    } catch (error) {
        console.error("Sign in error:", error);
        throw error;
    }
};

export const signInWithGoogle = async () => {
    try {
        const provider = new GoogleAuthProvider();

        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        const idToken = await user.getIdToken();

        const response = await fetch(`${API_URL}/auth/verify`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ idToken }),
        });

        const data = await response.json();

        // Check if user is banned
        if (response.status === 403 && data.message === "BANNED") {
            // Sign out the user immediately
            await signOut(auth);

            const error = new Error("User is banned");
            error.isBanned = true;
            error.banReason = data.banReason || "No reason provided";
            throw error;
        }

        if (!response.ok) {
            throw new Error("Failed to verify user with backend");
        }

        return { user, backendUser: data.user };
    } catch (error) {
        console.error("Google sign in error:", error);
        throw error;
    }
};


export const logOut = async () => {
    try {
        await signOut(auth);
    } catch (error) {
        console.error("Sign out error:", error);
        throw error;
    }
};

export const getAuthToken = async () => {
    const user = auth.currentUser;
    if (user) {
        return await user.getIdToken();
    }
    return null;
};