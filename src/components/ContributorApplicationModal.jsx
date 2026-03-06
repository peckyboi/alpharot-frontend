import { X } from "lucide-react";
import { useState } from "react";

export default function ContributorApplicationModal({ application, onClose, onApprove, onReject }) {
    const [rejectionReason, setRejectionReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [action, setAction] = useState(null);

    const handleApprove = async () => {
        setAction("approve");
        setSubmitting(true);
        setError("");
        try {
            await onApprove(application.applicationId);
            onClose();
        } catch (error) {
            console.error("Error approving application:", error);
            setError(error.message || "Failed to approve application");
        } finally {
            setSubmitting(false);
            setAction(null);
        }
    };

    const handleReject = async () => {
        if (!rejectionReason.trim()) {
            setError("Please provide a reason for rejection");
            return;
        }

        setAction("reject");
        setSubmitting(true);
        setError("");
        try {
            await onReject(application.applicationId, rejectionReason.trim());
            onClose();
        } catch (error) {
            console.error("Error rejecting application:", error);
            setError(error.message || "Failed to reject application");
        } finally {
            setSubmitting(false);
            setAction(null);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-dark-sidebar border border-dark-border rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-white">Review Contributor Application</h2>
                    <button
                        onClick={onClose}
                        className="text-text-secondary hover:text-white transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="mb-6">
                    <div className="mb-4">
                        <p className="text-text-secondary text-sm">Applicant:</p>
                        <p className="text-white font-semibold text-lg">{application.userName}</p>
                        <p className="text-text-secondary text-sm">{application.userEmail}</p>
                    </div>

                    <div className="mb-4">
                        <p className="text-text-secondary text-sm">Applied:</p>
                        <p className="text-white">{new Date(application.submittedAt).toLocaleString()}</p>
                    </div>

                    <div className="mb-4">
                        <p className="text-text-secondary text-sm mb-2">Application Reason:</p>
                        <div className="bg-dark-bg border border-dark-border rounded p-4">
                            <p className="text-white whitespace-pre-wrap">{application.applicationReason}</p>
                        </div>
                    </div>
                </div>

                <div className="mb-6">
                    <label className="block text-white font-medium mb-2">
                        Rejection Reason (if rejecting)
                    </label>
                    <textarea
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Enter reason for rejection..."
                        maxLength={500}
                        className="w-full bg-dark-bg border border-dark-border rounded px-3 py-2 text-white placeholder-text-secondary resize-none focus:outline-none focus:border-cyan-accent"
                        rows="3"
                    />
                    <p className="text-xs text-text-secondary mt-1">
                        {rejectionReason.length}/500 characters
                    </p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-900/20 border border-red-500 rounded">
                        <p className="text-red-400 text-sm">{error}</p>
                    </div>
                )}

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        className="flex-1 px-4 py-2 bg-dark-bg border border-dark-border text-white rounded hover:bg-dark-hover transition disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleReject}
                        disabled={submitting}
                        className="flex-1 px-4 py-2 rounded font-semibold transition disabled:opacity-50 bg-red-600 hover:bg-red-700 text-white"
                    >
                        {submitting && action === "reject" ? "Rejecting..." : "Reject"}
                    </button>
                    <button
                        onClick={handleApprove}
                        disabled={submitting}
                        className="flex-1 px-4 py-2 rounded font-semibold transition disabled:opacity-50 bg-green-600 hover:bg-green-700 text-white"
                    >
                        {submitting && action === "approve" ? "Approving..." : "Approve"}
                    </button>
                </div>
            </div>
        </div>
    );
}
