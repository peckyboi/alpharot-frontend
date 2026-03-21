import { useState, useEffect } from "react";
import ContributorApplicationModal from "../components/ContributorApplicationModal";
import { Button } from "@/components/retroui/Button";
import { Badge } from "@/components/retroui/Badge";
import { Card } from "@/components/retroui/Card";
import { Select } from "@/components/retroui/Select";
import { Loader } from "@/components/retroui/Loader";
import { Text } from "@/components/retroui/Text";
import { getApplications, approveApplication, rejectApplication } from "@/services/contributorApplicationService";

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
            const data = await getApplications({ page: currentPage, size: pageSize, status: statusFilter });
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
            await approveApplication(applicationId);
            fetchApplications();
        } catch (error) {
            console.error("Error approving application:", error);
            throw error;
        }
    };

    const handleReject = async (applicationId, reason) => {
        try {
            await rejectApplication(applicationId, reason);
            fetchApplications();
        } catch (error) {
            console.error("Error rejecting application:", error);
            throw error;
        }
    };

    const getStatusBadge = (status) => {
        const classMap = {
            PENDING: "bg-yellow-400 text-yellow-900 border-yellow-600",
            APPROVED: "bg-green-400 text-green-900 border-green-600",
            REJECTED: "bg-red-400 text-red-900 border-red-600",
        };

        return (
            <Badge size="sm" className={classMap[status] || ""}>
                {status}
            </Badge>
        );
    };

    if (loading && applications.length === 0) {
        return (
            <div className="p-8 flex justify-center items-center">
                <Loader size="lg" />
            </div>
        );
    }

    return (
        <div className="p-8">
            <div className="mb-6">
                <Text as="h2" className="mb-1">Contributor Applications</Text>
                <Text as="p" className="text-muted-foreground">
                    Review applications to become contributors ({totalCount} total)
                </Text>

                <div className="mt-6 mb-6 flex items-center gap-3">
                    <Text as="p" className="text-sm text-muted-foreground">Filter by status:</Text>
                    <Select
                        value={statusFilter}
                        onValueChange={(value) => {
                            setStatusFilter(value);
                            setCurrentPage(0);
                        }}
                    >
                        <Select.Trigger>
                            <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                            <Select.Item value="ALL">All Applications</Select.Item>
                            <Select.Item value="PENDING">Pending Only</Select.Item>
                            <Select.Item value="APPROVED">Approved</Select.Item>
                            <Select.Item value="REJECTED">Rejected</Select.Item>
                        </Select.Content>
                    </Select>
                </div>

                {error && (
                    <Card className="mb-6 w-full border-red-500 bg-red-900/20">
                        <Card.Content>
                            <Text as="p" className="text-red-400">{error}</Text>
                        </Card.Content>
                    </Card>
                )}

                <div className="rounded border-2 border-black overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-muted border-b-2 border-black">
                            <tr>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-50">
                                    Applicant
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-37.5">
                                    Submitted
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-75">
                                    Reason
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-25">
                                    Status
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-30">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {applications.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-muted-foreground">
                                        No applications found
                                    </td>
                                </tr>
                            ) : (
                                applications.map((application) => (
                                    <tr
                                        key={application.applicationId}
                                        className="border-b border-border hover:bg-muted/30 transition"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="font-medium text-foreground">
                                                    {application.userName}
                                                </span>
                                                <span className="text-sm text-muted-foreground">
                                                    {application.userEmail}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-muted-foreground">
                                            {new Date(application.submittedAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-muted-foreground">
                                            <div className="max-w-xs truncate">
                                                {application.applicationReason}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {getStatusBadge(application.status)}
                                        </td>
                                        <td className="px-6 py-4">
                                            {application.status === "PENDING" && (
                                                <Button
                                                    size="sm"
                                                    onClick={() => setSelectedApplication(application)}
                                                >
                                                    Review
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-3 mt-6">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage((prev) => Math.max(0, prev - 1))}
                            disabled={currentPage === 0}
                        >
                            Previous
                        </Button>
                        <Text as="p" className="text-sm text-muted-foreground">
                            Page {currentPage + 1} of {totalPages}
                        </Text>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1))}
                            disabled={currentPage >= totalPages - 1}
                        >
                            Next
                        </Button>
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
