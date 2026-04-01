import { useState } from "react";
import GoogleButton from "./GoogleButton";
import { signUpWithEmail } from "../../services/authService";
import { Card } from "@/components/retroui/Card";
import { Text } from "@/components/retroui/Text";
import { Label } from "@/components/retroui/Label";
import { Input } from "@/components/retroui/Input";
import { Button } from "@/components/retroui/Button";
import { Alert } from "@/components/retroui/Alert";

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
            // console.log("Sign up successful:", user, backendUser);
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
        <Card className="w-md p-10 flex flex-col justify-center">
            <Text as="h3" className="mb-6 text-center">Sign Up for AlphaRot</Text>

            <GoogleButton
                label="Continue with Google"
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
            />

            <div className="flex items-center gap-3 my-3">
                <div className="flex-1 h-px bg-border" />
                <Text as="p" className="text-sm text-muted-foreground">or</Text>
                <div className="flex-1 h-px bg-border" />
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                        id="signup-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        disabled={loading}
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                        id="signup-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        disabled={loading}
                    />
                    {password && (
                        <ul className="mt-1 flex flex-col gap-0.5">
                            {passwordRules.map((rule) => (
                                <li
                                    key={rule.label}
                                    className={`text-xs flex items-center gap-1.5 ${
                                        rule.test(password)
                                            ? "text-green-600 dark:text-green-400"
                                            : "text-muted-foreground"
                                    }`}
                                >
                                    <span>{rule.test(password) ? "✓" : "•"}</span>
                                    {rule.label}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="signup-confirm">Confirm Password</Label>
                    <Input
                        id="signup-confirm"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        disabled={loading}
                    />
                    {confirmPassword && (
                        <Text as="p" className={`text-xs mt-1 flex items-center gap-1.5 ${
                            password === confirmPassword
                                ? "text-green-600 dark:text-green-400"
                                : "text-destructive"
                        }`}>
                            <span>{password === confirmPassword ? "✓" : "✗"}</span>
                            {password === confirmPassword ? "Passwords match" : "Passwords do not match"}
                        </Text>
                    )}
                </div>

                {error && (
                    <Alert status="error">
                        <Text as="p" className="text-sm">{error}</Text>
                    </Alert>
                )}

                <Button
                    type="submit"
                    variant="default"
                    disabled={loading}
                    className="mt-2 w-full justify-center"
                >
                    {loading ? "Creating Account..." : "Create Account"}
                </Button>
            </form>

            <Text as="p" className="mt-4 text-sm text-muted-foreground text-center">
                Already have an account?{" "}
                <button
                    onClick={onSwitchToLogin}
                    className="text-primary hover:underline cursor-pointer font-semibold"
                >
                    Login
                </button>
            </Text>
        </Card>
    );
}
