import { X } from "lucide-react";
import { useState } from "react";

export default function FlagModal({ contentId, onClose, onSubmit }) {
    const [reason, setReason] = useState("");
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!reason) {
            setError("Please select a reason for flagging");
            return;
        }

        setSubmitting(true);
        setError("");

        try {
            await onSubmit(contentId, reason, comment);
            onClose();
        } catch (error) {
            console.error("Error submitting flag:", error);
            setError(error.message || "Failed to submit flag");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[100]">
            <div className="bg-dark-sidebar border border-dark-border rounded-lg p-6 w-full max-w-md">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-white">Flag Video</h2>
                    <button
                        onClick={onClose}
                        className="text-text-secondary hover:text-white transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="mb-6">
                        <p className="text-sm text-text-secondary mb-3">
                            Why are you flagging this video?
                        </p>

                        <label className="flex items-center gap-3 p-3 border border-dark-border rounded mb-2 cursor-pointer hover:bg-dark-hover transition">
                            <input
                                type="radio"
                                name="reason"
                                value="inappropriate"
                                checked={reason === "inappropriate"}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-4 h-4"
                            />
                            <div>
                                <p className="text-white font-medium">Inappropriate Content</p>
                                <p className="text-xs text-text-secondary">
                                    Contains offensive or harmful material
                                </p>
                            </div>
                        </label>

                        <label className="flex items-center gap-3 p-3 border border-dark-border rounded cursor-pointer hover:bg-dark-hover transition">
                            <input
                                type="radio"
                                name="reason"
                                value="misclassified"
                                checked={reason === "misclassified"}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-4 h-4"
                            />
                            <div>
                                <p className="text-white font-medium">Misclassified</p>
                                <p className="text-xs text-text-secondary">
                                    Content doesn't match its tags or description
                                </p>
                            </div>
                        </label>
                    </div>

                    <div className="mb-6">
                        <label className="block text-white font-medium mb-2">
                            Additional comments (optional)
                        </label>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Provide more details..."
                            maxLength={500}
                            className="w-full bg-dark-bg border border-dark-border rounded px-3 py-2 text-white placeholder-text-secondary resize-none focus:outline-none focus:border-cyan-accent"
                            rows="3"
                        />
                        <p className="text-xs text-text-secondary mt-1">
                            {comment.length}/500 characters
                        </p>
                    </div>

                    {error && (
                        <div className="mb-4 p-3 bg-red-900/20 border border-red-500 rounded">
                            <p className="text-red-400 text-sm">{error}</p>
                        </div>
                    )}

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="flex-1 px-4 py-2 bg-dark-bg border border-dark-border text-white rounded hover:bg-dark-hover transition disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex-1 px-4 py-2 rounded font-semibold transition disabled:opacity-50 bg-red-600 hover:bg-red-700 text-white"
                        >
                            {submitting ? "Submitting..." : "Submit Flag"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
