import { useState, useEffect } from "react";
import { getAuth } from "firebase/auth";

const API_URL = import.meta.env.VITE_API_URL;

export default function ContributorApplicationForm() {
    const [applicationReason, setApplicationReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [application, setApplication] = useState(null);
    const [loading, setLoading] = useState(true);
    const [agreedToGuidelines, setAgreedToGuidelines] = useState(false);

    useEffect(() => {
        fetchMyApplication();
    }, []);

    const fetchMyApplication = async () => {
        setLoading(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/contributor-applications/my-application`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                if (data.hasApplication) {
                    setApplication(data.application);
                }
            } else {
                console.error("Failed to fetch application:", response.status, response.statusText);
            }
        } catch (error) {
            console.error("Error fetching application:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!agreedToGuidelines) {
            setError("You must agree to the platform guidelines");
            return;
        }

        if (!applicationReason.trim()) {
            setError("Please provide a reason for your application");
            return;
        }

        setSubmitting(true);
        setError("");
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/contributor-applications/submit`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ reason: applicationReason.trim() }),
                }
            );

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to submit application");
            }

            const data = await response.json();
            setApplication(data.application);
            setSuccess(true);
            setApplicationReason("");
        } catch (error) {
            console.error("Error submitting application:", error);
            setError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const getDaysUntilReapply = (canReapplyAt) => {
        if (!canReapplyAt) return null;
        const reapplyDate = new Date(canReapplyAt);
        const now = new Date();
        const daysLeft = Math.ceil((reapplyDate - now) / (1000 * 60 * 60 * 24));
        return daysLeft > 0 ? daysLeft : 0;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-black text-white">
                <p>Loading...</p>
            </div>
        );
    }

    if (success) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-black text-white p-4">
                <div className="max-w-2xl w-full bg-dark-sidebar border border-dark-border rounded-lg p-8">
                    <div className="text-center">
                        <div className="w-16 h-16 bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold mb-2">Application Submitted!</h2>
                        <p className="text-text-secondary mb-6">
                            Thank you for applying to be a contributor. Our moderators will review your application soon.
                            You will receive an email notification once a decision has been made.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-6 py-2 bg-cyan-accent hover:brightness-110 text-dark-bg rounded font-semibold transition"
                        >
                            Refresh Page
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (application) {
        const status = application.status;
        const daysLeft = application.canReapplyAt ? getDaysUntilReapply(application.canReapplyAt) : null;

        return (
            <div className="flex items-center justify-center min-h-screen bg-black text-white p-4">
                <div className="max-w-2xl w-full bg-dark-sidebar border border-dark-border rounded-lg p-8">
                    <h2 className="text-2xl font-bold mb-6">Contributor Application Status</h2>

                    {status === "PENDING" && (
                        <div className="p-4 bg-yellow-900/20 border border-yellow-500 rounded-lg mb-6">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-yellow-900/40 rounded-full flex items-center justify-center">
                                    <svg className="w-6 h-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-yellow-400 font-semibold">Pending Review</h3>
                                    <p className="text-sm text-text-secondary">
                                        Your application is currently under review by our moderation team.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {status === "REJECTED" && (
                        <div className="p-4 bg-red-900/20 border border-red-500 rounded-lg mb-6">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-12 h-12 bg-red-900/40 rounded-full flex items-center justify-center">
                                    <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-red-400 font-semibold">Application Rejected</h3>
                                    <p className="text-sm text-text-secondary">
                                        Rejected on {new Date(application.reviewedAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                            <div className="pl-15 ml-3 border-l-2 border-red-500/30">
                                <p className="text-sm text-text-secondary mb-1">Reason:</p>
                                <p className="text-white mb-3">{application.rejectionReason}</p>
                                {daysLeft !== null && daysLeft > 0 && (
                                    <p className="text-sm text-red-400">
                                        You can reapply in {daysLeft} day{daysLeft !== 1 ? 's' : ''}.
                                    </p>
                                )}
                                {daysLeft === 0 && (
                                    <button
                                        onClick={() => {
                                            setApplication(null);
                                            setSuccess(false);
                                        }}
                                        className="mt-2 px-4 py-2 bg-cyan-accent hover:brightness-110 text-dark-bg rounded font-semibold text-sm transition"
                                    >
                                        Apply Again
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="bg-dark-bg border border-dark-border rounded p-4">
                        <p className="text-sm text-text-secondary mb-1">Your Application Reason:</p>
                        <p className="text-white">{application.applicationReason}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center min-h-screen bg-black text-white p-4">
            <div className="max-w-2xl w-full bg-dark-sidebar border border-dark-border rounded-lg p-8">
                <h2 className="text-2xl font-bold mb-2">Apply to Become a Contributor</h2>
                <p className="text-text-secondary mb-6">
                    As a contributor, you'll be able to upload brainrot content to help others learn through AlphaRot.
                </p>

                <div className="bg-dark-bg border border-dark-border rounded-lg p-6 mb-6">
                    <h3 className="text-lg font-semibold mb-3">Contributor Responsibilities</h3>
                    <ul className="space-y-2 text-text-secondary text-sm">
                        <li className="flex items-start gap-2">
                            <span className="text-cyan-accent mt-1">•</span>
                            <span>Upload high-quality, educational brainrot content</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-cyan-accent mt-1">•</span>
                            <span>Follow all platform guidelines and community standards</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-cyan-accent mt-1">•</span>
                            <span>Ensure content is appropriate and aligns with AlphaRot's educational mission</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-cyan-accent mt-1">•</span>
                            <span>Respect copyright and intellectual property rights</span>
                        </li>
                    </ul>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="mb-6">
                        <label className="block text-white font-medium mb-2">
                            Why do you want to be a contributor? <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={applicationReason}
                            onChange={(e) => setApplicationReason(e.target.value)}
                            placeholder="Explain why you want to contribute to AlphaRot and what kind of content you plan to create..."
                            maxLength={500}
                            className="w-full bg-dark-bg border border-dark-border rounded px-3 py-2 text-white placeholder-text-secondary resize-none focus:outline-none focus:border-cyan-accent"
                            rows="6"
                            required
                        />
                        <p className="text-xs text-text-secondary mt-1">
                            {applicationReason.length}/500 characters
                        </p>
                    </div>

                    <div className="mb-6">
                        <label className="flex items-start gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={agreedToGuidelines}
                                onChange={(e) => setAgreedToGuidelines(e.target.checked)}
                                className="mt-1"
                                required
                            />
                            <span className="text-sm text-text-secondary">
                                I agree to follow the platform guidelines and understand that violating them may result in my contributor status being revoked.
                            </span>
                        </label>
                    </div>

                    {error && (
                        <div className="mb-4 p-3 bg-red-900/20 border border-red-500 rounded">
                            <p className="text-red-400 text-sm">{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={submitting || !agreedToGuidelines}
                        className="w-full px-6 py-3 bg-cyan-accent hover:brightness-110 text-dark-bg rounded font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Submitting..." : "Submit Application"}
                    </button>
                </form>
            </div>
        </div>
    );
}
