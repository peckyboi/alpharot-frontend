import { useState, useEffect } from "react";
import GoogleButton from "./GoogleButton";
import { signInWithEmail } from "../../services/authService";

export default function LoginCard({ onLogin, onEmailNotVerified, onSwitchToSignUp, successMessage }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Check for ban reason from session storage
    useEffect(() => {
        const banReason = sessionStorage.getItem("banReason");
        if (banReason) {
            setError(`Your account has been banned. Reason: ${banReason}`);
            sessionStorage.removeItem("banReason");
        }
    }, []);

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const { user, backendUser } = await signInWithEmail(email, password);
            console.log("Login successful:", user, backendUser);
            onLogin(user, backendUser);
        } catch (error) {
            console.error("Login error:", error);

            if (error.isEmailNotVerified) {
                if (onEmailNotVerified) onEmailNotVerified();
                return;
            } else if (error.isBanned) {
                setError(`Your account has been banned. Reason: ${error.banReason}`);
            } else if (error.code === "auth/invalid-credential" || error.code === "auth/wrong-password") {
                setError("Invalid email or password.");
            } else if (error.code === "auth/user-not-found") {
                setError("No account found with this email.");
            } else if (error.code === "auth/invalid-email") {
                setError("Invalid email address.");
            } else if (error.code === "auth/too-many-requests") {
                setError("Too many failed attempts. Please try again later.");
            } else {
                setError("Login failed. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }

    const handleGoogleSuccess = (user, backendUser) => {
        onLogin(user, backendUser);
    };

    const handleGoogleError = (error) => {
        console.error("Google sign in error:", error);

        // Check if user is banned
        if (error.isBanned) {
            setError(`Your account has been banned. Reason: ${error.banReason}`);
        } else if (error.code === "auth/popup-closed-by-user") {
            setError("Sign-in popup was closed. Please try again.");
        } else if (error.code === "auth/cancelled-popup-request") {
            // User closed popup, no error message needed
        } else {
            setError("Google sign-in failed. Please try again.");
        }
    };

    return (
        <div className="bg-dark-card border border-dark-border rounded-lg w-md h-144 p-10 flex flex-col justify-center">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Login with Email</h2>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="login-email" className="text-sm text-text-secondary">
                        Email
                    </label>
                    <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        disabled={loading}
                        className="bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-cyan-accent transition-colors disabled:opacity-50"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <label htmlFor="login-password" className="text-sm text-text-secondary">
                        Password
                    </label>
                    <input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        disabled={loading}
                        className="bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-cyan-accent transition-colors disabled:opacity-50"
                    />
                </div>

                {successMessage && (
                    <p className="text-xs text-green-400">{successMessage}</p>
                )}

                {error && (
                    <p className="text-xs text-red-400">{error}</p>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 py-2.5 rounded-lg text-sm font-bold bg-cyan-accent text-light-bg hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? "Signing in..." : "Sign in"}
                </button>
            </form>

            <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-dark-border" />
                <span className="text-sm text-text-muted">or</span>
                <div className="flex-1 h-px bg-dark-border" />
            </div>

            <GoogleButton
                label="Continue with Google"
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
            />

            <p className="mt-4 text-sm text-text-muted text-center">
                Don't have an account?{" "}
                <button
                    onClick={onSwitchToSignUp}
                    className="text-cyan-accent hover:underline cursor-pointer"
                >
                    Sign Up
                </button>
            </p>
        </div>
    );
}