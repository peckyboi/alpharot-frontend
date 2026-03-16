import { useState, useEffect, useCallback } from "react";
import { Flag, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/retroui/Button";
import { Card } from "@/components/retroui/Card";
import { Loader } from "@/components/retroui/Loader";
import { Select } from "@/components/retroui/Select";
import ConfirmModal from "./ConfirmModal";
import VideoDetailModal from "./moderation/VideoDetailModal";
import DraggableTagManagement from "./tags/DraggableTagManagement";
import { getStatusBadge } from "../utils/videoHelpers";
import { formatDate } from "../utils/formatters";
import { getFlagsByContent, resolveFlag } from "../services/adminService";
import { getContentById, deleteContent, addTagToContent, removeTagFromContent } from "../services/contentService";
import { getApprovedTags } from "../services/tagService";

export default function FlaggedContentTab() {
    const [groupedFlags, setGroupedFlags] = useState({});
    const [videos, setVideos] = useState({});
    const [loading, setLoading] = useState(true);
    const [selectedContentId, setSelectedContentId] = useState(null);
    const [resolvingFlags, setResolvingFlags] = useState(false);
    const [deletingVideo, setDeletingVideo] = useState(false);
    const [resolution, setResolution] = useState("");
    const [statusFilter, setStatusFilter] = useState("PENDING");
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Tag management states
    const [removingTag, setRemovingTag] = useState(null);
    const [addingTag, setAddingTag] = useState(false);
    const [allTags, setAllTags] = useState([]);
    const [isDragging, setIsDragging] = useState(false);

    const selectedVideo = selectedContentId ? videos[selectedContentId] : null;

    const fetchAllTags = useCallback(async () => {
        try {
            const response = await getApprovedTags();
            if (response.status === 200) {
                setAllTags(response.data || []);
            }
        } catch (error) {
            console.error("Error fetching tags:", error);
        }
    }, []);

    useEffect(() => {
        fetchFlags();
        fetchAllTags();
    }, [statusFilter, fetchAllTags]);

    const fetchFlags = async () => {
        setLoading(true);
        try {
            const response = await getFlagsByContent(statusFilter);

            if (response.status === 200) {
                setGroupedFlags(response.data || {});

                const contentIds = Object.keys(response.data || {});
                await fetchVideoDetails(contentIds);
            }
        } catch (error) {
            console.error("Error fetching flags:", error);
            toast.error("Failed to load flagged content");
        } finally {
            setLoading(false);
        }
    };

    const fetchVideoDetails = async (contentIds) => {
        try {
            const videoData = {};
            for (const contentId of contentIds) {
                const response = await getContentById(contentId);

                if (response.status === 200) {
                    videoData[contentId] = response.data;
                }
            }
            setVideos(prevVideos => ({ ...prevVideos, ...videoData }));
        } catch (error) {
            console.error("Error fetching video details:", error);
        }
    };

    const handleResolveAllFlags = async (contentId) => {
        if (!resolution.trim()) {
            toast.error("Please provide resolution notes");
            return;
        }

        setResolvingFlags(true);
        try {
            const flags = groupedFlags[contentId] || [];

            for (const flag of flags) {
                if (flag.status === "PENDING") {
                    await resolveFlag(flag.flagId, resolution.trim());
                }
            }

            setSelectedContentId(null);
            setResolution("");
            fetchFlags();
            toast.success("All flags resolved successfully");
        } catch (error) {
            console.error("Error resolving flags:", error);
            toast.error("Failed to resolve flags");
        } finally {
            setResolvingFlags(false);
        }
    };

    const handleDeleteVideo = async () => {
        if (!selectedContentId) return;

        setDeletingVideo(true);
        try {
            const response = await deleteContent(selectedContentId);

            if (response.status === 200) {
                toast.success("Video deleted successfully (flags auto-resolved)");
                setSelectedContentId(null);
                setShowDeleteConfirm(false);
                fetchFlags();
            } else {
                toast.error("Failed to delete video");
            }
        } catch (error) {
            console.error("Error deleting video:", error);
            toast.error("Failed to delete video");
        } finally {
            setDeletingVideo(false);
        }
    };

    const handleRemoveTag = async (tagId) => {
        if (!selectedContentId) return;

        setRemovingTag(tagId);
        try {
            const response = await removeTagFromContent(selectedContentId, tagId);

            if (response.status === 200) {
                toast.success("Tag removed successfully");

                if (selectedVideo) {
                    const updatedTagIds = selectedVideo.tagIds?.filter(id => id !== tagId) || [];
                    setVideos(prev => ({
                        ...prev,
                        [selectedContentId]: { ...selectedVideo, tagIds: updatedTagIds }
                    }));
                }
            } else {
                toast.error("Failed to remove tag");
            }
        } catch (error) {
            console.error("Error removing tag:", error);
            toast.error("Failed to remove tag");
        } finally {
            setRemovingTag(null);
        }
    };

    const handleAddTag = async (tagId) => {
        if (!selectedContentId) return;

        setAddingTag(true);
        try {
            const response = await addTagToContent(selectedContentId, tagId);

            if (response.status === 200) {
                toast.success("Tag added successfully");

                if (selectedVideo) {
                    const updatedTagIds = [...(selectedVideo.tagIds || []), tagId];
                    setVideos(prev => ({
                        ...prev,
                        [selectedContentId]: { ...selectedVideo, tagIds: updatedTagIds }
                    }));
                }
            } else {
                toast.error("Failed to add tag");
            }
        } catch (error) {
            console.error("Error adding tag:", error);
            toast.error("Failed to add tag");
        } finally {
            setAddingTag(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader size="lg" />
            </div>
        );
    }

    const contentIds = Object.keys(groupedFlags);

    return (
        <div className="space-y-6">
            {/* Filter */}
            <Card className="w-full rounded-lg border-2 border-black p-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Flag className="w-5 h-5 text-foreground" />
                        <h3 className="text-lg font-semibold text-foreground">Flagged Content</h3>
                    </div>
                    <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val)}>
                        <Select.Trigger className="w-48">
                            <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                            <Select.Item value="PENDING">Pending Flags</Select.Item>
                            <Select.Item value="RESOLVED">Resolved Flags</Select.Item>
                        </Select.Content>
                    </Select>
                </div>
                <p className="text-muted-foreground text-sm mt-2">
                    {contentIds.length} video{contentIds.length !== 1 ? "s" : ""} with {statusFilter.toLowerCase()} flags
                </p>
            </Card>

            {/* Video Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {contentIds.map((contentId) => {
                    const video = videos[contentId];
                    const flags = groupedFlags[contentId] || [];
                    const flagCount = flags.length;

                    if (!video) return null;

                    const statusBadge = getStatusBadge(video.status);

                    return (
                        <Card
                            key={contentId}
                            onClick={() => setSelectedContentId(contentId)}
                            className="w-full rounded-lg border-2 border-black overflow-hidden cursor-pointer shadow-shadow hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
                        >
                            <div className="relative aspect-video bg-muted">
                                {video.url ? (
                                    <video
                                        src={video.url}
                                        className="w-full h-full object-cover"
                                        preload="metadata"
                                        onLoadedMetadata={(e) => { e.target.currentTime = 1; }}
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Play className="w-12 h-12 text-muted-foreground" />
                                    </div>
                                )}
                                <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                                    <span className={`px-2 py-1 rounded text-xs font-semibold border ${statusBadge.className}`}>
                                        {statusBadge.text}
                                    </span>
                                    <span className="px-2 py-1 bg-red-100 border border-red-600 text-red-800 rounded text-xs font-semibold flex items-center gap-1">
                                        <Flag className="w-3 h-3" />
                                        {flagCount}
                                    </span>
                                </div>
                            </div>
                            <div className="p-3">
                                <h4 className="text-sm font-semibold text-foreground truncate">
                                    {video.contentName || "Untitled"}
                                </h4>
                                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                    {video.contentDesc || "No description"}
                                </p>
                            </div>
                        </Card>
                    );
                })}
            </div>

            {contentIds.length === 0 && (
                <div className="text-center py-12">
                    <Flag className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No flagged content found</p>
                </div>
            )}

            {/* Video Detail Modal with Flags */}
            {selectedVideo && (
                <VideoDetailModal
                    video={selectedVideo}
                    onClose={() => setSelectedContentId(null)}
                    variant="split"
                    isDragging={isDragging}
                    tagManagementUI={
                        <DraggableTagManagement
                            assignedTagIds={selectedVideo.tagIds}
                            allTags={allTags}
                            onRemoveTag={handleRemoveTag}
                            onAddTag={handleAddTag}
                            removingTag={removingTag}
                            isDragging={isDragging}
                            onDragStart={() => setIsDragging(true)}
                            onDragEnd={() => setIsDragging(false)}
                        />
                    }
                    actions={
                        <Button
                            onClick={() => setShowDeleteConfirm(true)}
                            disabled={deletingVideo}
                            className="w-full bg-red-600 hover:bg-red-700 border-red-800 text-white justify-center"
                        >
                            {deletingVideo ? (
                                <><Loader size="sm" variant="outline" className="mr-2 [&>div]:border-white" />Deleting...</>
                            ) : (
                                "Delete Video (Auto-resolves Flags)"
                            )}
                        </Button>
                    }
                >
                    {/* Right column content - Flags section */}
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-semibold text-foreground flex items-center gap-2">
                            <Flag className="w-5 h-5 text-red-500" />
                            Flags ({(groupedFlags[selectedContentId] || []).length})
                        </h3>
                    </div>

                    {/* Flag List */}
                    <div className="space-y-3 mb-6 max-h-96 overflow-y-auto">
                        {(groupedFlags[selectedContentId] || []).map((flag) => (
                            <div key={flag.flagId} className="bg-background rounded-lg p-4 border-2 border-black">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-sm font-semibold text-foreground">
                                        {flag.userName || "Anonymous"}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded text-xs font-semibold border-2 border-black ${
                                        flag.status === "PENDING"
                                            ? "bg-yellow-100 text-yellow-800"
                                            : "bg-green-100 text-green-800"
                                    }`}>
                                        {flag.status}
                                    </span>
                                </div>
                                <p className="text-muted-foreground text-sm mb-1">
                                    <span className="font-semibold text-foreground">Reason: </span>{flag.reason || "No reason provided"}
                                </p>
                                {flag.comment && (
                                    <p className="text-muted-foreground text-sm mb-2">
                                        <span className="font-semibold text-foreground">Comment: </span>{flag.comment}
                                    </p>
                                )}
                                <p className="text-muted-foreground text-xs">
                                    {formatDate(flag.timestamp)}
                                </p>
                                {flag.resolution && (
                                    <div className="mt-2 pt-2 border-t-2 border-black">
                                        <p className="text-xs text-muted-foreground">
                                            <span className="font-semibold text-foreground">Resolution:</span> {flag.resolution}
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Resolve Flags Section */}
                    {statusFilter === "PENDING" && (
                        <div className="border-t-2 border-black pt-4">
                            <h4 className="text-sm font-semibold text-foreground mb-2">Resolve All Flags</h4>
                            <textarea
                                value={resolution}
                                onChange={(e) => setResolution(e.target.value)}
                                placeholder="Enter resolution notes..."
                                rows={3}
                                className="w-full px-3 py-2 bg-background border-2 border-black rounded text-foreground placeholder-muted-foreground mb-2 focus:outline-none resize-none"
                            />
                            <Button
                                onClick={() => handleResolveAllFlags(selectedContentId)}
                                disabled={resolvingFlags || !resolution.trim()}
                                className="w-full bg-green-600 hover:bg-green-700 border-green-800 text-white justify-center"
                            >
                                {resolvingFlags ? (
                                    <><Loader size="sm" variant="outline" className="mr-2 [&>div]:border-white" />Resolving...</>
                                ) : (
                                    "Resolve All Flags"
                                )}
                            </Button>
                        </div>
                    )}
                </VideoDetailModal>
            )}

            {/* Delete Confirm Modal */}
            <ConfirmModal
                isOpen={showDeleteConfirm}
                title="Delete Video"
                message="Are you sure you want to delete this video? All associated flags will be automatically resolved."
                onConfirm={handleDeleteVideo}
                onCancel={() => setShowDeleteConfirm(false)}
                confirmText="Delete"
                variant="danger"
            />
        </div>
    );
}
