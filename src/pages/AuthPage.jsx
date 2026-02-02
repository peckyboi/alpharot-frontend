import { useState } from "react";
import SignUpCard from "../components/SignUpCard";
import LoginCard from "../components/LoginCard";

export default function AuthPage({ onAuth }) {
    const [isLoginView, setIsLoginView] = useState(false);

    return (
        <main className="flex-1 overflow-y-auto p-8 flex items-center justify-center">
            {isLoginView ? (
                <LoginCard
                    onLogin={onAuth}
                    onSwitchToSignUp={() => setIsLoginView(false)}
                />
            ) : (
                <SignUpCard
                    onSignUp={onAuth}
                    onSwitchToLogin={() => setIsLoginView(true)}
                />
            )}
        </main>
    );
}
