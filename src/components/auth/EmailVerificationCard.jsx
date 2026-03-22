import { useState } from "react";
import { sendEmailVerification, reload, signOut } from "firebase/auth";
import { auth } from "../../config/firebase";
import { Card } from "@/components/retroui/Card";
import { Text } from "@/components/retroui/Text";
import { Button } from "@/components/retroui/Button";
import { Alert } from "@/components/retroui/Alert";
import { Badge } from "@/components/retroui/Badge";

export default function EmailVerificationCard({ onVerified, onBack }) {
    const [resendSuccess, setResendSuccess] = useState(false);
    const [checkLoading, setCheckLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [error, setError] = useState("");

    const email = auth.currentUser?.email || "";

    const handleResend = async () => {
        setResendLoading(true);
        setError("");
        setResendSuccess(false);
        try {
            await sendEmailVerification(auth.currentUser);
            setResendSuccess(true);
        } catch (err) {
            if (err.code === "auth/too-many-requests") {
                setError("Too many requests. Please wait a moment before trying again.");
            } else {
                setError("Failed to resend verification email. Please try again.");
            }
        } finally {
            setResendLoading(false);
        }
    };

    const handleCheckVerified = async () => {
        setCheckLoading(true);
        setError("");
        try {
            await reload(auth.currentUser);
            if (auth.currentUser.emailVerified) {
                onVerified();
            } else {
                setError("Email not verified yet. Please click the link in your inbox first.");
            }
        } catch (err) {
            setError("Could not check verification status. Please try again.");
        } finally {
            setCheckLoading(false);
        }
    };

    const handleBack = async () => {
        try {
            if (auth.currentUser) await signOut(auth);
        } catch (e) {
            console.error("Sign out error:", e);
        }
        onBack();
    };

    return (
        <Card className="w-md p-10 flex flex-col gap-6">
            <div className="text-center flex flex-col items-center gap-2">
                <div className="text-5xl mb-2">📧</div>
                <Text as="h3" className="text-center">Verify Your Email</Text>
                <Text as="p" className="text-sm text-muted-foreground">
                    We sent a verification link to
                </Text>
                <Badge variant="surface" size="sm" className="mt-1 break-all">
                    {email}
                </Badge>
            </div>

            <div className="border-2 rounded p-4 bg-muted">
                <Text as="p" className="text-sm">
                    Click the link in the email to activate your account.
                </Text>
                <Text as="p" className="text-xs text-muted-foreground mt-1.5">
                    Don't see it? Check your spam or junk folder.
                </Text>
            </div>

            {error && (
                <Alert status="error">
                    <Text as="p" className="text-sm">{error}</Text>
                </Alert>
            )}
            {resendSuccess && (
                <Alert status="success">
                    <Text as="p" className="text-sm">Verification email sent! Check your inbox.</Text>
                </Alert>
            )}

            <Button
                variant="default"
                size="lg"
                onClick={handleCheckVerified}
                disabled={checkLoading}
                className="w-full justify-center"
            >
                {checkLoading ? "Checking..." : "I Have Verified My Email"}
            </Button>

            <div className="flex flex-col gap-2 text-center">
                <button
                    onClick={handleResend}
                    disabled={resendLoading}
                    className="text-sm text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer font-semibold"
                >
                    {resendLoading ? "Sending..." : "Resend verification email"}
                </button>

                <button
                    onClick={handleBack}
                    className="text-sm text-muted-foreground hover:underline cursor-pointer"
                >
                    Back to Login
                </button>
            </div>
        </Card>
    );
}
