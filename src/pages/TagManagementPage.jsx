import { useEffect, useState, useCallback } from "react";
import { getAuth } from "firebase/auth";
import { RefreshCw, Search, Tag, X, Plus, Check } from "lucide-react";
import { toast } from "sonner";
import {
    getTagApprovalJobStatus,
    getTagCreateJobStatus,
    startTagApprovalJob,
    startTagCreateJob,
} from "../services/tagService";

// Retro UI Components
import { Button } from "@/components/retroui/Button";
import { Card } from "@/components/retroui/Card";
import { Input } from "@/components/retroui/Input";
import { Dialog } from "@/components/retroui/Dialog";
import { Badge } from "@/components/retroui/Badge";
import { Select } from "@/components/retroui/Select";
import { Label } from "@/components/retroui/Label";
import { Loader } from "@/components/retroui/Loader";
import { Text } from "@/components/retroui/Text";
import { Alert } from "@/components/retroui/Alert";

const API_URL = import.meta.env.VITE_API_URL;

export default function TagManagementPage() {
    const [tags, setTags] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [scope, setScope] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    // Tag creation state
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newTagName, setNewTagName] = useState("");
    const [newTagDesc, setNewTagDesc] = useState("");
    const [creating, setCreating] = useState(false);
    const [createStatus, setCreateStatus] = useState("");
    const [createProgress, setCreateProgress] = useState(0);
    const [createMessage, setCreateMessage] = useState("");
    const [createError, setCreateError] = useState(null);
    const [approvingTagId, setApprovingTagId] = useState(null);
    const [approvalStatus, setApprovalStatus] = useState("");
    const [approvalProgress, setApprovalProgress] = useState(0);
    const [approvalMessage, setApprovalMessage] = useState("");

    const fetchTags = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const endpoint =
                scope === "all"
                    ? `${API_URL}/tags`
                    : scope === "approved"
                      ? `${API_URL}/tags/approved`
                      : `${API_URL}/tags/pending`;

            const response = await fetch(endpoint, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (!response.ok) {
                throw new Error("Failed to fetch tags");
            }

            const data = await response.json();
            setTags(Array.isArray(data) ? data : []);
        } catch (fetchError) {
            console.error("Error fetching tags:", fetchError);
            setError(fetchError.message || "Failed to load tags");
        } finally {
            setLoading(false);
        }
    }, [scope]);

    useEffect(() => {
        fetchTags();
    }, [scope, refreshKey, fetchTags]);

    const handleCreateTag = async (e) => {
        e.preventDefault();
        if (!newTagName.trim()) return;

        setCreating(true);
        setCreateStatus("queued");
        setCreateProgress(0);
        setCreateMessage("Queued for tag creation");
        setCreateError(null);

        try {
            const startResponse = await startTagCreateJob({
                tagName: newTagName.trim(),
                isApproved: true,
            });
            const jobId = startResponse?.data?.job_id;

            if (!jobId) {
                throw new Error("No create job ID received.");
            }

            const pollInterval = 200;
            const maxAttempts = 450;
            let attempts = 0;
            let isCompleted = false;

            while (attempts < maxAttempts) {
                attempts++;
                const statusResponse = await getTagCreateJobStatus(jobId);
                const job = statusResponse?.data;

                if (!job) {
                    throw new Error("Failed to retrieve create progress.");
                }

                const status = (job.status || "queued").toLowerCase();
                const progress = typeof job.progress === "number" ? job.progress : 0;
                const message = typeof job.message === "string" ? job.message : "";

                setCreateStatus(status);
                setCreateProgress(progress);
                setCreateMessage(message);

                if (status === "completed") {
                    isCompleted = true;
                    break;
                }

                if (status === "failed") {
                    const errorMsg = job.error || "Failed to create tag";
                    setCreateError(errorMsg);
                    toast.error("Failed to create tag.", { description: errorMsg });
                    return;
                }

                await new Promise((resolve) => setTimeout(resolve, pollInterval));
            }

            if (!isCompleted) {
                toast.error("Tag creation timed out.", {
                    description: "Creation is taking longer than expected. Please refresh shortly.",
                });
                return;
            }

            setNewTagName("");
            setNewTagDesc("");
            setCreateError(null);
            setShowCreateModal(false);
            setRefreshKey((prev) => prev + 1);
            toast.success("Tag created successfully!");
        } catch (err) {
            console.error("Error creating tag:", err);
            const errorMsg =
                err?.response?.data?.error ||
                err?.response?.data ||
                err.message ||
                "Failed to create tag";
            setCreateError(errorMsg);
            toast.error("Failed to create tag.", { description: errorMsg });
        } finally {
            setCreating(false);
        }
    };

    const handleApproveTag = async (tagId, tagName) => {
        setApprovingTagId(tagId);
        setApprovalStatus("queued");
        setApprovalProgress(0);
        setApprovalMessage("Queued for approval and badge generation");

        try {
            const startResponse = await startTagApprovalJob(tagId);
            const jobId = startResponse?.data?.job_id;

            if (!jobId) {
                throw new Error("No approval job ID received.");
            }

            const pollInterval = 200;
            const maxAttempts = 450;
            let attempts = 0;

            while (attempts < maxAttempts) {
                attempts++;
                const statusResponse = await getTagApprovalJobStatus(jobId);
                const job = statusResponse?.data;

                if (!job) {
                    throw new Error("Failed to retrieve approval progress.");
                }

                const status = (job.status || "queued").toLowerCase();
                const progress = typeof job.progress === "number" ? job.progress : 0;
                const message = typeof job.message === "string" ? job.message : "";

                setApprovalStatus(status);
                setApprovalProgress(progress);
                setApprovalMessage(message);

                if (status === "completed") {
                    setRefreshKey((prev) => prev + 1);
                    toast.success(`Tag "${tagName}" approved successfully!`);
                    return;
                }

                if (status === "failed") {
                    const errorMsg = job.error || "Badge generation failed.";
                    toast.error("Failed to approve tag.", { description: errorMsg });
                    return;
                }

                await new Promise((resolve) => setTimeout(resolve, pollInterval));
            }

            toast.error("Approval timed out.", {
                description: "Badge generation is taking longer than expected. Please refresh shortly.",
            });
        } catch (err) {
            console.error("Error approving tag:", err);
            const errorMsg =
                err?.response?.data?.error ||
                err?.response?.data ||
                err.message ||
                "Badge generation failed.";
            toast.error("Failed to approve tag.", { description: errorMsg });
        } finally {
            setApprovingTagId(null);
            setApprovalStatus("");
            setApprovalProgress(0);
            setApprovalMessage("");
        }
    };

    const filteredTags = tags.filter((tag) =>
        (tag.tagName || "").toLowerCase().includes(searchQuery.trim().toLowerCase()),
    );
    const normalizedCreateProgress = Math.max(0, Math.min(100, createProgress));
    const normalizedApprovalProgress = Math.max(0, Math.min(100, approvalProgress));

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    const renderStatusBadge = (isApproved) => (
        <Badge
            variant="surface"
            size="sm"
            className={
                isApproved
                    ? "bg-green-400 text-green-900 border-2 border-green-800"
                    : "bg-yellow-400 text-yellow-900 border-2 border-yellow-800"
            }
        >
            {isApproved ? "Approved" : "Pending"}
        </Badge>
    );

    return (
        <div className="bg-background text-foreground min-h-screen">
            <div className="p-8">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-8">
                        <div>
                            <Text as="h1" className="mb-2">Tag Management</Text>
                            <Text as="p" className="text-muted-foreground">
                                Review and moderate tags
                            </Text>
                        </div>
                        <div className="flex gap-3">
                            <Button
                                variant="default"
                                size="md"
                                onClick={() => {
                                    setCreateError(null);
                                    setShowCreateModal(true);
                                }}
                                className="gap-2"
                            >
                                <Plus className="w-4 h-4" />
                                Create Tag
                            </Button>
                            <Button
                                variant="secondary"
                                size="md"
                                onClick={() => setRefreshKey((prev) => prev + 1)}
                                disabled={loading}
                                className="gap-2"
                            >
                                {loading ? (
                                    <Loader size="sm" />
                                ) : (
                                    <RefreshCw className="w-4 h-4" />
                                )}
                                Refresh
                            </Button>
                        </div>
                    </div>

                    {/* Error Alert */}
                    {error && (
                        <Alert status="error" className="mb-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <Alert.Title>Error</Alert.Title>
                                    <Alert.Description>{error}</Alert.Description>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setError(null)}
                                    className="text-red-800"
                                >
                                    <X className="w-4 h-4" />
                                </Button>
                            </div>
                        </Alert>
                    )}

                    {/* Filters */}
                    <Card className="mb-6 w-full">
                        <Card.Content className="pt-4">
                            <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4">
                                <div>
                                    <Label className="block text-sm font-medium mb-2">
                                        Scope
                                    </Label>
                                    <Select value={scope} onValueChange={setScope}>
                                        <Select.Trigger className="w-full">
                                            <Select.Value />
                                        </Select.Trigger>
                                        <Select.Content>
                                            <Select.Item value="pending">Pending</Select.Item>
                                            <Select.Item value="approved">Approved</Select.Item>
                                            <Select.Item value="all">All</Select.Item>
                                        </Select.Content>
                                    </Select>
                                </div>

                                <div>
                                    <Label className="block text-sm font-medium mb-2">
                                        Search
                                    </Label>
                                    <div className="relative">
                                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10" />
                                        <Input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search tags by name..."
                                            className="pl-9"
                                        />
                                    </div>
                                </div>
                            </div>
                        </Card.Content>
                    </Card>

                    {/* Tags Table */}
                    <div className="rounded border-2 border-black overflow-x-auto">
                            {loading && tags.length === 0 ? (
                                <div className="p-8 flex items-center justify-center gap-3 text-muted-foreground">
                                    <Loader size="md" />
                                    <Text as="p">Loading tags...</Text>
                                </div>
                            ) : filteredTags.length === 0 ? (
                                <div className="p-8 text-center text-muted-foreground">
                                    <Text as="p">
                                        {searchQuery.trim()
                                            ? "No tags match your search"
                                            : "No tags found for this scope"}
                                    </Text>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-muted border-b-2 border-black">
                                            <tr>
                                                <th className="text-left px-6 py-3 text-sm font-medium text-muted-foreground whitespace-nowrap">
                                                    Tag
                                                </th>
                                                <th className="text-left px-6 py-3 text-sm font-medium text-muted-foreground whitespace-nowrap">
                                                    Status
                                                </th>
                                                <th className="text-left px-6 py-3 text-sm font-medium text-muted-foreground whitespace-nowrap">
                                                    Created
                                                </th>
                                                <th className="text-left px-6 py-3 text-sm font-medium text-muted-foreground whitespace-nowrap">
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredTags.map((tag) => (
                                                <tr
                                                    key={tag.tagId}
                                                    className="border-b-2 last:border-b-0 hover:bg-accent/50 transition-colors"
                                                >
                                                    <td className="px-4 py-3">
                                                        <Text as="p" className="font-semibold">{tag.tagName}</Text>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {renderStatusBadge(tag.isApproved)}
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-muted-foreground">
                                                        {formatDate(tag.createdAt)}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {!tag.isApproved && (
                                                            <div className="min-w-[190px] space-y-2">
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    disabled={approvingTagId !== null}
                                                                    onClick={() => handleApproveTag(tag.tagId, tag.tagName)}
                                                                    className="gap-1.5 text-xs"
                                                                >
                                                                    <Check className="w-3.5 h-3.5" />
                                                                    {approvingTagId === tag.tagId ? "Generating badge..." : "Approve"}
                                                                </Button>

                                                                {approvingTagId === tag.tagId && (
                                                                    <div>
                                                                        <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
                                                                            <span className="capitalize">{approvalStatus || "queued"}</span>
                                                                            <span>{Math.round(normalizedApprovalProgress)}%</span>
                                                                        </div>
                                                                        <div
                                                                            className="w-full h-2.5 bg-muted border-2 border-black rounded overflow-hidden"
                                                                            role="progressbar"
                                                                            aria-label="Tag badge generation progress"
                                                                            aria-valuemin={0}
                                                                            aria-valuemax={100}
                                                                            aria-valuenow={Math.round(normalizedApprovalProgress)}
                                                                        >
                                                                            <div
                                                                                className="h-full bg-primary transition-all duration-500 ease-out"
                                                                                style={{ width: `${normalizedApprovalProgress}%` }}
                                                                            />
                                                                        </div>
                                                                        {!!approvalMessage && (
                                                                            <p className="mt-1 text-[11px] text-muted-foreground">
                                                                                {approvalMessage}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                    </div>
                </div>
            </div>

            {/* Create Tag Dialog */}
            <Dialog open={showCreateModal} onOpenChange={(open) => {
                setShowCreateModal(open);
                if (!open) {
                    setCreating(false);
                    setCreateStatus("");
                    setCreateProgress(0);
                    setCreateMessage("");
                    setCreateError(null);
                }
            }}>
                <Dialog.Content size="md">
                    <Dialog.Header>
                        <div className="flex items-center gap-2">
                            <Tag className="w-5 h-5" />
                            <Text as="h4" className="font-bold">Create New Tag</Text>
                        </div>
                    </Dialog.Header>

                    <form onSubmit={handleCreateTag}>
                        <div className="p-4 space-y-4">
                            <div>
                                <Label className="block text-sm font-medium mb-2">
                                    Tag Name *
                                </Label>
                                <Input
                                    type="text"
                                    value={newTagName}
                                    onChange={(e) => {
                                        setNewTagName(e.target.value);
                                        setCreateError(null);
                                    }}
                                    placeholder="Enter tag name..."
                                    required
                                    autoFocus
                                />
                            </div>

                            <div>
                                <Label className="block text-sm font-medium mb-2">
                                    Description (optional)
                                </Label>
                                <textarea
                                    value={newTagDesc}
                                    onChange={(e) => setNewTagDesc(e.target.value)}
                                    placeholder="Enter tag description..."
                                    rows={3}
                                    className="w-full px-4 py-2 rounded border-2 shadow-md transition focus:outline-hidden focus:shadow-xs resize-none"
                                />
                            </div>

                            {createError && (
                                <Alert status="error">
                                    <Alert.Description>{createError}</Alert.Description>
                                </Alert>
                            )}

                            {(creating || createProgress > 0) && (
                                <div>
                                    <div className="flex justify-between text-xs text-muted-foreground mb-2">
                                        <span className="capitalize">{createStatus || "queued"}</span>
                                        <span>{Math.round(normalizedCreateProgress)}%</span>
                                    </div>
                                    <div
                                        className="w-full h-3 bg-muted border-2 border-black rounded overflow-hidden"
                                        role="progressbar"
                                        aria-label="Tag creation progress"
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-valuenow={Math.round(normalizedCreateProgress)}
                                    >
                                        <div
                                            className="h-full bg-primary transition-all duration-500 ease-out"
                                            style={{ width: `${normalizedCreateProgress}%` }}
                                        />
                                    </div>
                                    {!!createMessage && (
                                        <p className="mt-2 text-xs text-muted-foreground">{createMessage}</p>
                                    )}
                                </div>
                            )}
                        </div>

                        <Dialog.Footer>
                            <Button
                                type="button"
                                variant="outline"
                                size="md"
                                onClick={() => {
                                    setShowCreateModal(false);
                                    setCreateError(null);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="default"
                                size="md"
                                disabled={!newTagName.trim() || creating}
                                className="gap-2"
                            >
                                {creating ? (
                                    <>
                                        <Loader size="sm" variant="secondary" />
                                        Creating...
                                    </>
                                ) : (
                                    "Create Tag"
                                )}
                            </Button>
                        </Dialog.Footer>
                    </form>
                </Dialog.Content>
            </Dialog>
        </div>
    );
}
