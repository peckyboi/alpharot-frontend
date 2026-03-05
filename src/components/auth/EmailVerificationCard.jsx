import { useState } from "react";
import { sendEmailVerification, reload, signOut } from "firebase/auth";
import { auth } from "../../config/firebase";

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
        <div className="bg-dark-card border border-dark-border rounded-lg w-md p-10 flex flex-col gap-6">
            <div className="text-center">
                <div className="text-5xl mb-4">📧</div>
                <h2 className="text-2xl font-bold text-white mb-2">Verify Your Email</h2>
                <p className="text-text-secondary text-sm">
                    We sent a verification link to
                </p>
                <p className="text-cyan-accent font-medium text-sm mt-1 break-all">{email}</p>
            </div>

            <div className="bg-dark-bg border border-dark-border rounded-lg p-4 text-sm text-text-secondary flex flex-col gap-1.5">
                <p>Click the link in the email to activate your account.</p>
                <p className="text-text-muted text-xs">Don't see it? Check your spam or junk folder.</p>
            </div>

            {error && (
                <p className="text-xs text-red-400">{error}</p>
            )}
            {resendSuccess && (
                <p className="text-xs text-green-400">Verification email sent! Check your inbox.</p>
            )}

            <button
                onClick={handleCheckVerified}
                disabled={checkLoading}
                className="py-2.5 rounded-lg text-sm font-bold bg-cyan-accent text-light-bg hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {checkLoading ? "Checking..." : "I Have Verified My Email"}
            </button>

            <div className="flex flex-col gap-2 text-center">
                <button
                    onClick={handleResend}
                    disabled={resendLoading}
                    className="text-sm text-cyan-accent hover:underline disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                    {resendLoading ? "Sending..." : "Resend verification email"}
                </button>

                <button
                    onClick={handleBack}
                    className="text-sm text-text-muted hover:text-white transition-colors cursor-pointer"
                >
                    Back to Login
                </button>
            </div>
        </div>
    );
}
