import { useState, useEffect } from "react";
import { getAuth } from "firebase/auth";
import { Flag, User, Calendar, Check } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

export default function FlaggedContentTab() {
    const [flags, setFlags] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedFlag, setSelectedFlag] = useState(null);
    const [resolution, setResolution] = useState("");
    const [resolving, setResolving] = useState(false);
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [statusFilter, setStatusFilter] = useState("PENDING");

    useEffect(() => {
        fetchFlags();
    }, [currentPage, statusFilter]);

    const fetchFlags = async () => {
        setLoading(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/admin/flags?page=${currentPage}&size=20&status=${statusFilter}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setFlags(data.flags || []);
                setTotalPages(data.totalPages || 0);
            }
        } catch (error) {
            console.error("Error fetching flags:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleResolve = async () => {
        if (!resolution.trim()) {
            alert("Please provide resolution notes");
            return;
        }

        setResolving(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/admin/flags/${selectedFlag.flagId}/resolve`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ resolution: resolution.trim() }),
                }
            );

            if (response.ok) {
                setSelectedFlag(null);
                setResolution("");
                fetchFlags();
            } else {
                const error = await response.json();
                alert(error.error || "Failed to resolve flag");
            }
        } catch (error) {
            console.error("Error resolving flag:", error);
            alert("Failed to resolve flag");
        } finally {
            setResolving(false);
        }
    };

    const getReasonBadge = (reason) => {
        const styles = {
            inappropriate: "bg-red-900/20 text-red-400 border-red-500",
            misclassified: "bg-yellow-900/20 text-yellow-400 border-yellow-500",
        };
        return styles[reason] || "bg-gray-900/20 text-gray-400 border-gray-500";
    };

    if (loading && flags.length === 0) {
        return (
            <div className="flex items-center justify-center p-8">
                <p className="text-text-secondary">Loading flagged content...</p>
            </div>
        );
    }

    return (
        <div className="p-8">
            <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-white">Flagged Content</h2>
                    <select
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setCurrentPage(0);
                        }}
                        className="bg-dark-sidebar border border-dark-border text-white px-4 py-2 rounded cursor-pointer focus:outline-none focus:border-cyan-accent"
                    >
                        <option value="PENDING">Pending</option>
                        <option value="RESOLVED">Resolved</option>
                        <option value="ALL">All</option>
                    </select>
                </div>

                <div className="bg-dark-sidebar border border-dark-border rounded-lg overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-dark-bg border-b border-dark-border">
                        <tr>
                            <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary">
                                Video ID
                            </th>
                            <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary">
                                Reported By
                            </th>
                            <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary">
                                Reason
                            </th>
                            <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary">
                                Submitted
                            </th>
                            <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary">
                                Actions
                            </th>
                        </tr>
                        </thead>
                        <tbody>
                        {flags.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="px-6 py-8 text-center text-text-secondary">
                                    No flagged content found
                                </td>
                            </tr>
                        ) : (
                            flags.map((flag) => (
                                <tr
                                    key={flag.flagId}
                                    className="border-b border-dark-border hover:bg-dark-hover transition"
                                >
                                    <td className="px-6 py-4">
                                            <span className="text-white font-mono text-sm">
                                                {flag.contentId.substring(0, 12)}...
                                            </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col">
                                            <span className="text-white">{flag.userName}</span>
                                            <span className="text-xs text-text-secondary">
                                                    {flag.userEmail}
                                                </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                            <span
                                                className={`px-3 py-1 rounded-full text-xs font-semibold border ${getReasonBadge(
                                                    flag.reason
                                                )}`}
                                            >
                                                {flag.reason}
                                            </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-text-secondary">
                                        {new Date(flag.submittedAt).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4">
                                        {flag.status === "PENDING" && (
                                            <button
                                                onClick={() => setSelectedFlag(flag)}
                                                className="px-4 py-1.5 bg-cyan-accent hover:brightness-110 text-black rounded font-semibold text-sm transition"
                                            >
                                                Review
                                            </button>
                                        )}
                                        {flag.status === "RESOLVED" && (
                                            <span className="text-green-400 text-sm">Resolved</span>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-2 mt-6">
                        <button
                            onClick={() => setCurrentPage((prev) => Math.max(0, prev - 1))}
                            disabled={currentPage === 0}
                            className="px-4 py-2 bg-dark-sidebar border border-dark-border text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-dark-hover transition"
                        >
                            Previous
                        </button>
                        <span className="text-text-secondary">
                            Page {currentPage + 1} of {totalPages}
                        </span>
                        <button
                            onClick={() => setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1))}
                            disabled={currentPage >= totalPages - 1}
                            className="px-4 py-2 bg-dark-sidebar border border-dark-border text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-dark-hover transition"
                        >
                            Next
                        </button>
                    </div>
                )}
            </div>

            {selectedFlag && (
                <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
                    <div className="bg-dark-sidebar border border-dark-border rounded-lg p-6 w-full max-w-2xl">
                        <h3 className="text-xl font-bold text-white mb-4">Flag Details</h3>

                        <div className="mb-4">
                            <p className="text-sm text-text-secondary mb-1">Content ID:</p>
                            <p className="text-white font-mono">{selectedFlag.contentId}</p>
                        </div>

                        <div className="mb-4">
                            <p className="text-sm text-text-secondary mb-1">Reason:</p>
                            <span
                                className={`px-3 py-1 rounded-full text-sm font-semibold border ${getReasonBadge(
                                    selectedFlag.reason
                                )}`}
                            >
                                {selectedFlag.reason}
                            </span>
                        </div>

                        {selectedFlag.comment && (
                            <div className="mb-4">
                                <p className="text-sm text-text-secondary mb-1">Additional Comments:</p>
                                <p className="text-white bg-dark-bg p-3 rounded border border-dark-border">
                                    {selectedFlag.comment}
                                </p>
                            </div>
                        )}

                        <div className="mb-6">
                            <label className="block text-white font-medium mb-2">
                                Resolution Notes *
                            </label>
                            <textarea
                                value={resolution}
                                onChange={(e) => setResolution(e.target.value)}
                                placeholder="Describe the action taken..."
                                className="w-full bg-dark-bg border border-dark-border rounded px-3 py-2 text-white placeholder-text-secondary resize-none focus:outline-none focus:border-cyan-accent"
                                rows="4"
                            />
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => {
                                    setSelectedFlag(null);
                                    setResolution("");
                                }}
                                disabled={resolving}
                                className="flex-1 px-4 py-2 bg-dark-bg border border-dark-border text-white rounded hover:bg-dark-hover transition disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleResolve}
                                disabled={resolving}
                                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-semibold transition disabled:opacity-50"
                            >
                                {resolving ? "Resolving..." : "Mark as Resolved"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
