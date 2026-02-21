import { X } from "lucide-react";
import { useState } from "react";

export default function BanModal({ user, onClose, onConfirm }) {
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const isBanning = !user.isBanned;
    const title = isBanning ? "Ban User" : "Unban User";
    const actionText = isBanning ? "Ban" : "Unban";

    const handleSubmit = async () => {
        if (isBanning && !reason.trim()) {
            setError("Please provide a reason for banning this user");
            return;
        }

        setSubmitting(true);
        setError("");
        try {
            await onConfirm(user.userId, isBanning ? reason : null);
            onClose();
        } catch (error) {
            console.error("Error toggling ban:", error);
            setError(error.message || `Failed to ${isBanning ? "ban" : "unban"} user`);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-dark-sidebar border border-dark-border rounded-lg p-6 w-full max-w-md">
                {/* Header */}
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-white">{title}</h2>
                    <button
                        onClick={onClose}
                        className="text-text-secondary hover:text-white transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* User Info */}
                <div className="mb-4">
                    <p className="text-text-secondary text-sm">User:</p>
                    <p className="text-white font-semibold">{user.name} (@{user.username})</p>
                    <p className="text-text-secondary text-sm">{user.email}</p>
                </div>

                {/* Ban Reason (only when banning) */}
                {isBanning ? (
                    <div className="mb-6">
                        <label className="block text-white font-medium mb-2">
                            Reason for ban <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Enter the reason for banning this user..."
                            maxLength={500}
                            className="w-full bg-dark-bg border border-dark-border rounded px-3 py-2 text-white placeholder-text-secondary resize-none focus:outline-none focus:border-cyan-accent"
                            rows="4"
                        />
                        <p className="text-xs text-text-secondary mt-1">
                            {reason.length}/500 characters
                        </p>
                    </div>
                ) : (
                    <div className="mb-6">
                        <p className="text-white">
                            Are you sure you want to unban this user?
                        </p>
                        {user.banReason && (
                            <div className="mt-2 p-3 bg-dark-bg border border-dark-border rounded">
                                <p className="text-text-secondary text-sm">Previously banned for:</p>
                                <p className="text-white">{user.banReason}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Error Message */}
                {error && (
                    <div className="mb-4 p-3 bg-red-900/20 border border-red-500 rounded">
                        <p className="text-red-400 text-sm">{error}</p>
                    </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        className="flex-1 px-4 py-2 bg-dark-bg border border-dark-border text-white rounded hover:bg-dark-hover transition disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className={`flex-1 px-4 py-2 rounded font-semibold transition disabled:opacity-50 ${
                            isBanning
                                ? "bg-red-600 hover:bg-red-700 text-white"
                                : "bg-cyan-accent hover:brightness-110 text-dark-bg"
                        }`}
                    >
                        {submitting ? "Processing..." : actionText}
                    </button>
                </div>
            </div>
        </div>
    );
}
