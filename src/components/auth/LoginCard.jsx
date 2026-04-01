import { useState, useEffect } from "react";
import GoogleButton from "./GoogleButton";
import { signInWithEmail } from "../../services/authService";
import { Card } from "@/components/retroui/Card";
import { Text } from "@/components/retroui/Text";
import { Label } from "@/components/retroui/Label";
import { Input } from "@/components/retroui/Input";
import { Button } from "@/components/retroui/Button";
import { Alert } from "@/components/retroui/Alert";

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
            // console.log("Login successful:", user, backendUser);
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
        <Card className="w-md p-10 flex flex-col justify-center">
            <Text as="h3" className="mb-6 text-center">Login with Email</Text>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        disabled={loading}
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        disabled={loading}
                    />
                </div>

                {successMessage && (
                    <Alert status="success">
                        <Text as="p" className="text-sm">{successMessage}</Text>
                    </Alert>
                )}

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
                    {loading ? "Signing in..." : "Sign in"}
                </Button>
            </form>

            <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-border" />
                <Text as="p" className="text-sm text-muted-foreground">or</Text>
                <div className="flex-1 h-px bg-border" />
            </div>

            <GoogleButton
                label="Continue with Google"
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
            />

            <Text as="p" className="mt-4 text-sm text-muted-foreground text-center">
                Don't have an account?{" "}
                <button
                    onClick={onSwitchToSignUp}
                    className="text-primary hover:underline cursor-pointer font-semibold"
                >
                    Sign Up
                </button>
            </Text>
        </Card>
    );
}
