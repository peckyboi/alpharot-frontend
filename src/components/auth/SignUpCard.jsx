import { useState } from "react";
import GoogleButton from "./GoogleButton";
import { signUpWithEmail } from "../../services/authService";

const passwordRules = [
    { label: "At least 8 characters", test: (pw) => pw.length >= 8 },
    { label: "1 uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
    { label: "1 lowercase letter", test: (pw) => /[a-z]/.test(pw) },
    { label: "1 number", test: (pw) => /[0-9]/.test(pw) },
    { label: "1 special character", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export default function SignUpCard({ onSignUp, onVerificationPending, onSwitchToLogin }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const allRulesPass = passwordRules.every((r) => r.test(password));

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (!allRulesPass) {
            setError("Password does not meet all criteria.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            const { user, backendUser, emailVerificationSent } = await signUpWithEmail(email, password);
            console.log("Sign up successful:", user, backendUser);
            if (emailVerificationSent && onVerificationPending) {
                onVerificationPending();
            } else {
                onSignUp(user, backendUser);
            }
        } catch (error) {
            console.error("Sign up error:", error);

            if (error.code === "auth/email-already-in-use") {
                setError("An account with this email already exists.");
            } else if (error.code === "auth/invalid-email") {
                setError("Invalid email address.");
            } else if (error.code === "auth/weak-password") {
                setError("Password is too weak. Please use a stronger password.");
            } else {
                setError("Sign up failed. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }

    const handleGoogleSuccess = (user, backendUser) => {
        onSignUp(user, backendUser);
    };

    const handleGoogleError = (error) => {
        console.error("Google sign in error:", error);
        if (error.code === "auth/popup-closed-by-user") {
            setError("Sign-in popup was closed. Please try again.");
        } else if (error.code === "auth/cancelled-popup-request") {
            // User closed popup
        } else {
            setError("Google sign-in failed. Please try again.");
        }
    };

    return (
        <div className="bg-dark-card border border-dark-border rounded-lg w-md h-auto p-10 flex flex-col justify-center">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Sign Up for AlphaRot</h2>

            <GoogleButton
                label="Continue with Google"
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
            />

            <div className="flex items-center gap-3 my-3">
                <div className="flex-1 h-px bg-dark-border" />
                <span className="text-sm text-text-muted">or</span>
                <div className="flex-1 h-px bg-dark-border" />
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="signup-email" className="text-sm text-text-secondary">
                        Email
                    </label>
                    <input
                        id="signup-email"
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
                    <label htmlFor="signup-password" className="text-sm text-text-secondary">
                        Password
                    </label>
                    <input
                        id="signup-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        disabled={loading}
                        className="bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-cyan-accent transition-colors disabled:opacity-50"
                    />
                    {password && (
                        <ul className="mt-1 flex flex-col gap-0.5">
                            {passwordRules.map((rule) => (
                                <li
                                    key={rule.label}
                                    className={`text-xs flex items-center gap-1.5 ${
                                        rule.test(password)
                                            ? "text-green-400"
                                            : "text-text-muted"
                                    }`}
                                >
                                    <span>{rule.test(password) ? "\u2713" : "\u2022"}</span>
                                    {rule.label}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="flex flex-col gap-1.5">
                    <label htmlFor="signup-confirm" className="text-sm text-text-secondary">
                        Confirm Password
                    </label>
                    <input
                        id="signup-confirm"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        disabled={loading}
                        className="bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-cyan-accent transition-colors disabled:opacity-50"
                    />
                    {confirmPassword && (
                        <p className={`text-xs mt-1 flex items-center gap-1.5 ${
                            password === confirmPassword
                                ? "text-green-400"
                                : "text-red-400"
                        }`}>
                            <span>{password === confirmPassword ? "\u2713" : "\u2717"}</span>
                            {password === confirmPassword ? "Passwords match" : "Passwords do not match"}
                        </p>
                    )}
                </div>

                {error && (
                    <p className="text-xs text-red-400">{error}</p>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 py-2.5 rounded-lg text-sm font-bold bg-cyan-accent text-light-bg hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? "Creating Account..." : "Create Account"}
                </button>
            </form>

            <p className="mt-4 text-sm text-text-muted text-center">
                Already have an account?{" "}
                <button
                    onClick={onSwitchToLogin}
                    className="text-cyan-accent hover:underline cursor-pointer"
                >
                    Login
                </button>
            </p>
        </div>
    );
}