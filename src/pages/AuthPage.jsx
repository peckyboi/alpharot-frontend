import { useState } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../config/firebase";
import { toast } from "sonner";
import SignUpCard from "../components/auth/SignUpCard";
import LoginCard from "../components/auth/LoginCard";
import EmailVerificationCard from "../components/auth/EmailVerificationCard";

function hasUnverifiedEmailUser() {
    const currentUser = auth.currentUser;
    return (
        currentUser &&
        !currentUser.emailVerified &&
        currentUser.providerData.some((p) => p.providerId === "password")
    );
}

export default function AuthPage() {
    const [view, setView] = useState(() =>
        hasUnverifiedEmailUser() ? "verify-email" : "login"
    );
    const [loginSuccessMessage, setLoginSuccessMessage] = useState("");
    const { user, userRole, roleLoading } = useOutletContext();

    if (user) {
        if (roleLoading) return null;
        if (userRole === 'admin') return <Navigate to="/admin" replace />;
        if (userRole === 'moderator') return <Navigate to="/user-management" replace />;
        return <Navigate to="/home" replace />;
    }

    const handleAuth = (firebaseUser, backendUser) => {
        // console.log("Authentication successful:", firebaseUser.email, backendUser);
        toast.success("Logged in successfully!");
        // No explicit navigate — the if (user) check above redirects once Layout sets the role
    };

    const handleVerificationPending = () => {
        setView("verify-email");
    };

    const handleEmailNotVerified = () => {
        setView("verify-email");
    };

    const handleVerified = async () => {
        try {
            if (auth.currentUser) await signOut(auth);
        } catch (e) {
            console.error("Sign out error:", e);
        }
        setLoginSuccessMessage("Email verified! You can now sign in.");
        setView("login");
    };

    const handleBackFromVerification = () => {
        setLoginSuccessMessage("");
        setView("login");
    };

    return (
        <main className="h-full overflow-y-auto p-8 flex items-center justify-center">
            {view === "verify-email" ? (
                <EmailVerificationCard
                    onVerified={handleVerified}
                    onBack={handleBackFromVerification}
                />
            ) : view === "signup" ? (
                <SignUpCard
                    onSignUp={handleAuth}
                    onVerificationPending={handleVerificationPending}
                    onSwitchToLogin={() => setView("login")}
                />
            ) : (
                <LoginCard
                    onLogin={handleAuth}
                    onEmailNotVerified={handleEmailNotVerified}
                    onSwitchToSignUp={() => setView("signup")}
                    successMessage={loginSuccessMessage}
                />
            )}
        </main>
    );
}
