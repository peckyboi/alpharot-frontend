import { useState } from "react";
import GoogleButton from "./GoogleButton";

export default function LoginCard({ onLogin, onSwitchToSignUp }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    function handleSubmit(e) {
        e.preventDefault();
        // TODO: real login logic
        onLogin();
    }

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
                        className="bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-cyan-accent transition-colors"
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
                        className="bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-cyan-accent transition-colors"
                    />
                </div>

                <button
                    type="submit"
                    className="mt-2 py-2.5 rounded-lg text-sm font-bold bg-cyan-accent text-dark-bg hover:brightness-110 transition-all cursor-pointer"
                >
                    Sign in
                </button>
            </form>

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
