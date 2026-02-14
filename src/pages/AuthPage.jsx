import { useState } from "react";
import { useNavigate, Navigate, useOutletContext } from "react-router-dom";
import SignUpCard from "../components/SignUpCard";
import LoginCard from "../components/LoginCard";

export default function AuthPage() {
    const [isLoginView, setIsLoginView] = useState(false);
    const navigate = useNavigate();
    const { user } = useOutletContext();

    // Redirect to home if already logged in
    if (user) {
        return <Navigate to="/home" replace />;
    }

    const handleAuth = (firebaseUser, backendUser) => {
        console.log(
            "Authentication successful:",
            firebaseUser.email,
            backendUser,
        );
        navigate("/home");
    };

    return (
        <main className="flex-1 overflow-y-auto p-8 flex items-center justify-center">
            {isLoginView ? (
                <SignUpCard
                    onSignUp={handleAuth}
                    onSwitchToLogin={() => setIsLoginView(false)}
                />
            ) : (
                <LoginCard
                    onLogin={handleAuth}
                    onSwitchToSignUp={() => setIsLoginView(true)}
                />
            )}
        </main>
    );
}
