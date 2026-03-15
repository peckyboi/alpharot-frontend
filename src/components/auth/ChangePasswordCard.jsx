import { useState } from "react";
import { getAuth, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "firebase/auth";
import { Check, X } from "lucide-react";
import { Button } from "@/components/retroui/Button";
import { Text } from "@/components/retroui/Text";
import { Input } from "@/components/retroui/Input";
import { Label } from "@/components/retroui/Label";
import { Alert } from "@/components/retroui/Alert";
import { Loader } from "@/components/retroui/Loader";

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
        if (newPassword === currentPassword) {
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
                setError("Too many requests, try again later.");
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
        <div className="w-full max-w-sm mx-auto space-y-8 animate-fade-in pt-12 px-4">
            <Text as="h2" className="mb-10 text-center">Change Password</Text>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex w-full justify-between items-center gap-4 py-2 border-b-2 border-border">
                    <Label className="w-1/3 shrink-0">Current</Label>
                    <Input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Verify it's you"
                        required
                        className="w-2/3 border-0 shadow-none text-right focus-visible:ring-0 bg-transparent"
                    />
                </div>

                <div className="pt-2">
                    <div className="flex w-full justify-between items-center gap-4 py-2 border-b-2 border-border">
                        <Label className="w-1/3 shrink-0">New</Label>
                        <Input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Strong password"
                            required
                            className="w-2/3 border-0 shadow-none text-right focus-visible:ring-0 bg-transparent"
                        />
                    </div>

                    {newPassword && (
                        <div className="grid grid-cols-1 gap-1 mt-3 pl-2">
                            {passwordRules.map((rule) => (
                                <div
                                    key={rule.label}
                                    className={`text-xs flex items-center gap-2 ${rule.test(newPassword) ? "text-green-600" : "text-muted-foreground"}`}
                                >
                                    {rule.test(newPassword) ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                                    {rule.label}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex w-full justify-between items-center gap-4 py-2 border-b-2 border-border">
                    <Label className="w-1/3 shrink-0">Confirm</Label>
                    <Input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat password"
                        required
                        className={`w-2/3 border-0 shadow-none text-right focus-visible:ring-0 bg-transparent ${
                            confirmPassword && newPassword !== confirmPassword ? "text-destructive" : ""
                        }`}
                    />
                </div>

                {error && (
                    <Alert status="error">
                        <Alert.Description className="text-red-800">{error}</Alert.Description>
                    </Alert>
                )}

                <div className="flex gap-4 pt-6">
                    <Button type="button" variant="outline" onClick={onCancel} className="w-1/2 justify-center">
                        Cancel
                    </Button>
                    <Button type="submit" disabled={loading} className="w-1/2 justify-center">
                        {loading ? <><Loader size="sm" className="mr-2" />Updating...</> : "Update"}
                    </Button>
                </div>
            </form>
        </div>
    );
}
