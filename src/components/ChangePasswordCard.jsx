import { useState } from "react";
import { getAuth, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "firebase/auth";
import { ShieldCheck, Lock, AlertCircle, Check, X } from "lucide-react";

export default function ChangePasswordCard({ onCancel, onSuccess }) {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const passwordRules = [
        { label: "At least 8 characters", test: (pw) => pw.length >= 8 },
        { label: "1 uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
        { label: "1 lowercase letter", test: (pw) => /[a-z]/.test(pw) },
        { label: "1 number", test: (pw) => /[0-9]/.test(pw) },
        { label: "1 special character", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
    ];

    const allRulesPass = passwordRules.every((r) => r.test(newPassword));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (newPassword === currentPassword){
            setError("New password cannot be the same as the current one.");
            return;
        }

        if (!allRulesPass) {
            setError("Password does not meet all the criteria");
            return;
        }

        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) {
            setError("You must be logged in.");
            return;
        }

        setLoading(true);

        try {
            const credential = EmailAuthProvider.credential(user.email, currentPassword);
            await reauthenticateWithCredential(user, credential);
            await updatePassword(user, newPassword);
            onSuccess();
        } catch (err) {
            console.error(err);
            if (err.code === 'auth/invalid-credential') {
                setError("Current password is incorrect.");
            } else if (err.code === 'auth/too-many-requests') {
                setError("Too many requests, try again later.")
            } else if (err.code === 'auth/requires-recent-login') {
                setError("Please log out and log in again.");
            } else {
                setError("Failed to update password.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-sm mx-auto space-y-8 animate-fade-in pt-12">
            <h1 className="text-3xl font-bold mb-10 text-center">Change Password</h1>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Current Password - Matching InputRow Style */}
                <div className="flex w-full justify-between items-center py-2 border-b border-gray-900">
                    <span className="text-gray-400 font-medium w-1/3">Current</span>
                    <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Verify it's you"
                        required
                        className="w-2/3 bg-transparent text-right text-white focus:outline-none focus:text-cyan-400 transition-colors"
                    />
                </div>

                <div className="pt-4">
                    {/* New Password */}
                    <div className="flex w-full justify-between items-center py-2 border-b border-gray-900">
                        <span className="text-gray-400 font-medium w-1/3">New</span>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Strong password"
                            required
                            className="w-2/3 bg-transparent text-right text-white focus:outline-none focus:text-cyan-400 transition-colors"
                        />
                    </div>

                    {/* Rules Checklist - Matching the Dark/Cyan vibe */}
                    {newPassword && (
                        <div className="grid grid-cols-1 gap-1 mt-3 pl-2">
                            {passwordRules.map((rule) => (
                                <div key={rule.label} className={`text-xs flex items-center gap-2 ${rule.test(newPassword) ? "text-green-400" : "text-gray-600"}`}>
                                    {rule.test(newPassword) ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                                    {rule.label}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Confirm Password */}
                <div className="flex w-full justify-between items-center py-2 border-b border-gray-900">
                    <span className="text-gray-400 font-medium w-1/3">Confirm</span>
                    <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat password"
                        required
                        className={`w-2/3 bg-transparent text-right text-white focus:outline-none transition-colors ${
                            confirmPassword && newPassword !== confirmPassword ? "text-red-400" : "focus:text-cyan-400"
                        }`}
                    />
                </div>

                {/* Error Box */}
                {error && (
                    <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 p-3 rounded border border-red-500/20">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {error}
                    </div>
                )}

                {/* Buttons - Exactly matching ProfileEdit */}
                <div className="flex gap-4 pt-6">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="w-1/2 bg-gray-800 text-white font-bold py-3 rounded hover:bg-gray-700 transition cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-1/2 bg-cyan-500 text-white font-bold py-3 rounded hover:bg-cyan-400 transition shadow-lg shadow-cyan-500/20 cursor-pointer disabled:opacity-50"
                    >
                        {loading ? "Updating..." : "Update"}
                    </button>
                </div>
            </form>
        </div>
    );
}