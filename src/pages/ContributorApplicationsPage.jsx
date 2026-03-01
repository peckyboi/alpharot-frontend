import { useState, useEffect } from "react";
import { getAuth } from "firebase/auth";
import ContributorApplicationModal from "../components/ContributorApplicationModal";

const API_URL = import.meta.env.VITE_API_URL;

export default function ContributorApplicationsPage() {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [statusFilter, setStatusFilter] = useState("PENDING");
    const [selectedApplication, setSelectedApplication] = useState(null);
    const [error, setError] = useState(null);

    const pageSize = 20;

    useEffect(() => {
        fetchApplications();
    }, [currentPage, statusFilter]);

    const fetchApplications = async () => {
        setLoading(true);
        setError(null);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/admin/contributor-applications?page=${currentPage}&size=${pageSize}&status=${statusFilter}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (!response.ok) {
                throw new Error("Failed to fetch applications");
            }

            const data = await response.json();
            setApplications(data.applications);
            setTotalCount(data.totalCount);
            setTotalPages(data.totalPages);
        } catch (error) {
            console.error("Error fetching applications:", error);
            setError("Failed to load applications. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (applicationId) => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/admin/contributor-applications/${applicationId}/approve`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to approve application");
            }

            fetchApplications();
        } catch (error) {
            console.error("Error approving application:", error);
            throw error;
        }
    };

    const handleReject = async (applicationId, reason) => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/admin/contributor-applications/${applicationId}/reject`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ reason }),
                }
            );

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to reject application");
            }

            fetchApplications();
        } catch (error) {
            console.error("Error rejecting application:", error);
            throw error;
        }
    };

    const getStatusBadge = (status) => {
        const styles = {
            PENDING: "bg-yellow-900/20 text-yellow-400 border-yellow-500",
            APPROVED: "bg-green-900/20 text-green-400 border-green-500",
            REJECTED: "bg-red-900/20 text-red-400 border-red-500",
        };

        return (
            <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${styles[status] || ""}`}>
                {status}
            </span>
        );
    };

    if (loading && applications.length === 0) {
        return (
            <div className="p-8 text-center">
                <p className="text-text-secondary">Loading applications...</p>
            </div>
        );
    }

    return (
        <div className="p-8">
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-white mb-2">Contributor Applications</h1>
                <p className="text-text-secondary">
                    Review applications to become contributors ({totalCount} total)
                </p>

                <div className="mt-6 mb-6">
                    <label className="text-sm text-text-secondary mr-3">
                        Filter by status:
                    </label>
                    <select
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setCurrentPage(0);
                        }}
                        className="bg-dark-sidebar border border-dark-border text-white px-4 py-2 rounded cursor-pointer focus:outline-none focus:border-cyan-accent"
                    >
                        <option value="ALL">All Applications</option>
                        <option value="PENDING">Pending Only</option>
                        <option value="APPROVED">Approved</option>
                        <option value="REJECTED">Rejected</option>
                    </select>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-900/20 border border-red-500 rounded-lg">
                        <p className="text-red-400">{error}</p>
                    </div>
                )}

                <div className="bg-dark-sidebar border border-dark-border rounded-lg overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-dark-bg border-b border-dark-border">
                            <tr>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[200px]">
                                    Applicant
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[150px]">
                                    Submitted
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[300px]">
                                    Reason
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[100px]">
                                    Status
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[120px]">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {applications.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-text-secondary">
                                        No applications found
                                    </td>
                                </tr>
                            ) : (
                                applications.map((application) => (
                                    <tr
                                        key={application.applicationId}
                                        className="border-b border-dark-border hover:bg-dark-hover transition"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="font-medium text-white">
                                                    {application.userName}
                                                </span>
                                                <span className="text-sm text-text-secondary">
                                                    {application.userEmail}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-text-secondary">
                                            {new Date(application.submittedAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-text-secondary">
                                            <div className="max-w-xs truncate">
                                                {application.applicationReason}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {getStatusBadge(application.status)}
                                        </td>
                                        <td className="px-6 py-4">
                                            {application.status === "PENDING" && (
                                                <button
                                                    onClick={() => setSelectedApplication(application)}
                                                    className="px-4 py-1.5 bg-cyan-accent hover:brightness-110 text-dark-bg rounded font-semibold text-sm transition"
                                                >
                                                    Review
                                                </button>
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

            {selectedApplication && (
                <ContributorApplicationModal
                    application={selectedApplication}
                    onClose={() => setSelectedApplication(null)}
                    onApprove={handleApprove}
                    onReject={handleReject}
                />
            )}
        </div>
    );
}
