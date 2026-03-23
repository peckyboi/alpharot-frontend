import { useState, useEffect } from "react";
import ContributorApplicationModal from "../components/ContributorApplicationModal";
import { Button } from "@/components/retroui/Button";
import { Badge } from "@/components/retroui/Badge";
import { Card } from "@/components/retroui/Card";
import { Select } from "@/components/retroui/Select";
import { Loader } from "@/components/retroui/Loader";
import { Text } from "@/components/retroui/Text";
import { Input } from "@/components/retroui/Input";
import { Label } from "@/components/retroui/Label";
import { Alert } from "@/components/retroui/Alert";
import { getApplications, approveApplication, rejectApplication } from "@/services/contributorApplicationService";
import { inviteModerator } from "@/services/adminService";
import { useOutletContext } from "react-router-dom";

const TABS = [
    { key: "contributor", label: "Contributor Applications" },
    { key: "moderator", label: "Invite Moderator" },
];

export default function ContributorApplicationsPage() {
    const { userRole } = useOutletContext();
    const isAdmin = userRole?.toLowerCase() === "admin";

    const [activeTab, setActiveTab] = useState("contributor");

    // Contributor applications state
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [statusFilter, setStatusFilter] = useState("PENDING");
    const [selectedApplication, setSelectedApplication] = useState(null);
    const [error, setError] = useState(null);

    // Moderator invite state
    const [inviteEmail, setInviteEmail] = useState("");
    const [inviteLoading, setInviteLoading] = useState(false);
    const [inviteMessage, setInviteMessage] = useState("");
    const [inviteError, setInviteError] = useState("");

    const pageSize = 20;

    useEffect(() => {
        if (activeTab === "contributor") fetchApplications();
    }, [currentPage, statusFilter, activeTab]);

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

    const handleInvite = async (e) => {
        e.preventDefault();
        if (!inviteEmail) {
            setInviteError("Please enter an email address");
            return;
        }
        setInviteLoading(true);
        setInviteMessage("");
        setInviteError("");
        try {
            const result = await inviteModerator(inviteEmail);
            if (result.success) {
                setInviteMessage(result.message);
                setInviteEmail("");
            } else {
                setInviteError(result.error);
            }
        } catch (err) {
            setInviteError(err.message);
        } finally {
            setInviteLoading(false);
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

    const TabBar = () => {
        const visibleTabs = isAdmin ? TABS : TABS.filter(t => t.key !== "moderator");
        return (
            <div className="flex gap-8 mb-6 border-b-2 border-black">
                {visibleTabs.map(({ key, label }) => (
                    <button
                        key={key}
                        onClick={() => setActiveTab(key)}
                        className={`pb-2 font-bold text-sm transition border-b-2 cursor-pointer ${
                            activeTab === key
                                ? "text-foreground border-foreground"
                                : "text-muted-foreground border-transparent hover:text-foreground"
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>
        );
    };

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-6xl mx-auto">
                <Text as="h2" className="mb-1">Applications</Text>
                <Text as="p" className="text-muted-foreground mb-6">
                    Manage contributor applications and moderator invitations
                </Text>

                <TabBar />

                {/* Contributor Applications Tab */}
                {activeTab === "contributor" && (
                    <>
                        <div className="mb-6 flex items-center gap-3">
                            <Text as="p" className="text-sm text-muted-foreground">
                                {totalCount} total applications
                            </Text>
                            <div className="ml-auto flex items-center gap-3">
                                <Text as="p" className="text-sm text-muted-foreground">Filter:</Text>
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
                                        <Select.Item value="ALL">All</Select.Item>
                                        <Select.Item value="PENDING">Pending</Select.Item>
                                        <Select.Item value="APPROVED">Approved</Select.Item>
                                        <Select.Item value="REJECTED">Rejected</Select.Item>
                                    </Select.Content>
                                </Select>
                            </div>
                        </div>

                        {error && (
                            <Card className="mb-6 w-full border-red-500 bg-red-900/20">
                                <Card.Content>
                                    <Text as="p" className="text-red-400">{error}</Text>
                                </Card.Content>
                            </Card>
                        )}

                        {loading && applications.length === 0 ? (
                            <div className="flex justify-center items-center py-20">
                                <Loader size="lg" />
                            </div>
                        ) : (
                            <>
                                <div className="rounded border-2 border-black overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-muted border-b-2 border-black">
                                        <tr>
                                            <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-50">Applicant</th>
                                            <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-37.5">Submitted</th>
                                            <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-75">Reason</th>
                                            <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-25">Status</th>
                                            <th className="text-left px-6 py-4 text-sm font-semibold text-muted-foreground min-w-30">Actions</th>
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
                                                            <span className="font-medium text-foreground">{application.userName}</span>
                                                            <span className="text-sm text-muted-foreground">{application.userEmail}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm text-muted-foreground">
                                                        {new Date(application.submittedAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4 text-sm text-muted-foreground">
                                                        <div className="max-w-xs truncate">{application.applicationReason}</div>
                                                    </td>
                                                    <td className="px-6 py-4">{getStatusBadge(application.status)}</td>
                                                    <td className="px-6 py-4">
                                                        {application.status === "PENDING" && (
                                                            <Button size="sm" onClick={() => setSelectedApplication(application)}>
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
                            </>
                        )}
                    </>
                )}

                {/* Invite Moderator Tab — admin only */}
                {activeTab === "moderator" && isAdmin && (
                    <div className="flex flex-col items-center">
                        <div className="w-full max-w-xl">
                            <Card className="w-full mb-6">
                                <Card.Header>
                                    <Card.Title>Invite Moderator</Card.Title>
                                </Card.Header>
                                <Card.Content className="space-y-6">
                                    <form onSubmit={handleInvite} className="space-y-4">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="inviteEmail">
                                                Email Address <span className="text-muted-foreground font-normal">(must NOT have an existing account)</span>
                                            </Label>
                                            <Input
                                                id="inviteEmail"
                                                type="email"
                                                value={inviteEmail}
                                                onChange={(e) => setInviteEmail(e.target.value)}
                                                placeholder="newmoderator@example.com"
                                                disabled={inviteLoading}
                                            />
                                            <Text as="p" className="text-xs text-muted-foreground">
                                                This person will receive an invitation email and become a moderator when they sign up
                                            </Text>
                                        </div>
                                        <Button type="submit" disabled={inviteLoading} className="w-full justify-center">
                                            {inviteLoading ? <Loader size="sm" variant="secondary" /> : "Send Moderator Invitation"}
                                        </Button>
                                    </form>

                                    {inviteMessage && (
                                        <Alert status="success">
                                            <Alert.Title>Invitation Sent</Alert.Title>
                                            <Alert.Description className="text-green-800">
                                                <p>{inviteMessage}</p>
                                                <p className="mt-1">They will automatically become a moderator when they create their account.</p>
                                            </Alert.Description>
                                        </Alert>
                                    )}

                                    {inviteError && (
                                        <Alert status="error">
                                            <Alert.Description className="text-red-800">{inviteError}</Alert.Description>
                                        </Alert>
                                    )}
                                </Card.Content>
                            </Card>

                            <Card className="w-full mb-6">
                                <Card.Header>
                                    <Card.Title>How Moderator Invitations Work</Card.Title>
                                </Card.Header>
                                <Card.Content>
                                    <ol className="space-y-3 text-sm text-muted-foreground">
                                        <li className="flex gap-3">
                                            <span className="font-bold text-foreground">1.</span>
                                            <span>You enter the email of someone who does NOT have an account yet</span>
                                        </li>
                                        <li className="flex gap-3">
                                            <span className="font-bold text-foreground">2.</span>
                                            <span>They receive an invitation email with sign-up instructions</span>
                                        </li>
                                        <li className="flex gap-3">
                                            <span className="font-bold text-foreground">3.</span>
                                            <span>When they create their account using that email, they automatically become a moderator</span>
                                        </li>
                                        <li className="flex gap-3">
                                            <span className="font-bold text-foreground">4.</span>
                                            <span>They can immediately access all moderator features</span>
                                        </li>
                                    </ol>
                                </Card.Content>
                            </Card>

                            <Alert status="warning">
                                <Alert.Title>Important Restrictions</Alert.Title>
                                <Alert.Description className="text-yellow-800">
                                    <ul className="space-y-1">
                                        <li>• You can ONLY invite people who don't have accounts yet</li>
                                        <li>• If someone already has an account, the invitation will be rejected</li>
                                        <li>• Make sure to use the exact email they will sign up with</li>
                                    </ul>
                                </Alert.Description>
                            </Alert>
                        </div>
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
        </main>
    );
}
