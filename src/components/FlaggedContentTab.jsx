import { useState, useEffect, useCallback } from "react";
import { Flag, Play, Loader2 } from "lucide-react";
import { showToast } from "./Toast";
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
            showToast("Failed to load flagged content", "error");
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
            showToast("Please provide resolution notes", "error");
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
            showToast("All flags resolved successfully", "success");
        } catch (error) {
            console.error("Error resolving flags:", error);
            showToast("Failed to resolve flags", "error");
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
                showToast("Video deleted successfully (flags auto-resolved)", "success");
                setSelectedContentId(null);
                setShowDeleteConfirm(false);
                fetchFlags();
            } else {
                showToast("Failed to delete video", "error");
            }
        } catch (error) {
            console.error("Error deleting video:", error);
            showToast("Failed to delete video", "error");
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
                showToast("Tag removed successfully", "success");

                // Update selected video
                if (selectedVideo) {
                    const updatedTagIds = selectedVideo.tagIds?.filter(id => id !== tagId) || [];
                    setVideos(prev => ({
                        ...prev,
                        [selectedContentId]: { ...selectedVideo, tagIds: updatedTagIds }
                    }));
                }
            } else {
                showToast("Failed to remove tag", "error");
            }
        } catch (error) {
            console.error("Error removing tag:", error);
            showToast("Failed to remove tag", "error");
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
                showToast("Tag added successfully", "success");

                // Update selected video
                if (selectedVideo) {
                    const updatedTagIds = [...(selectedVideo.tagIds || []), tagId];
                    setVideos(prev => ({
                        ...prev,
                        [selectedContentId]: { ...selectedVideo, tagIds: updatedTagIds }
                    }));
                }
            } else {
                showToast("Failed to add tag", "error");
            }
        } catch (error) {
            console.error("Error adding tag:", error);
            showToast("Failed to add tag", "error");
        } finally {
            setAddingTag(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-cyan-accent" />
            </div>
        );
    }

    const contentIds = Object.keys(groupedFlags);

    return (
        <div className="space-y-6">
            {/* Filter */}
            <div className="bg-dark-card rounded-lg border border-dark-border p-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Flag className="w-5 h-5 text-cyan-accent" />
                        <h3 className="text-lg font-semibold text-white">Flagged Content</h3>
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-3 py-2 bg-dark-sidebar border border-dark-border rounded text-white focus:outline-none focus:border-cyan-accent transition"
                    >
                        <option value="PENDING">Pending Flags</option>
                        <option value="RESOLVED">Resolved Flags</option>
                    </select>
                </div>
                <p className="text-text-secondary text-sm mt-2">
                    {contentIds.length} video{contentIds.length !== 1 ? "s" : ""} with {statusFilter.toLowerCase()} flags
                </p>
            </div>

            {/* Video Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {contentIds.map((contentId) => {
                    const video = videos[contentId];
                    const flags = groupedFlags[contentId] || [];
                    const flagCount = flags.length;

                    if (!video) return null;

                    const statusBadge = getStatusBadge(video.status);

                    return (
                        <div
                            key={contentId}
                            onClick={() => setSelectedContentId(contentId)}
                            className="bg-dark-card rounded-lg border border-dark-border overflow-hidden cursor-pointer hover:border-cyan-accent transition group"
                        >
                            <div className="relative aspect-video bg-dark-bg">
                                {video.url ? (
                                    <video
                                        src={video.url}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Play className="w-12 h-12 text-text-muted" />
                                    </div>
                                )}
                                <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                                    <span className={`px-2 py-1 rounded text-xs font-semibold border ${statusBadge.className}`}>
                                        {statusBadge.text}
                                    </span>
                                    <span className="px-2 py-1 bg-red-600 text-white rounded text-xs font-semibold flex items-center gap-1">
                                        <Flag className="w-3 h-3" />
                                        {flagCount}
                                    </span>
                                </div>
                            </div>
                            <div className="p-3">
                                <h4 className="text-sm font-semibold text-white truncate">
                                    {video.contentName || "Untitled"}
                                </h4>
                                <p className="text-xs text-text-secondary mt-1 line-clamp-2">
                                    {video.contentDesc || "No description"}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {contentIds.length === 0 && (
                <div className="text-center py-12">
                    <Flag className="w-12 h-12 text-text-muted mx-auto mb-4" />
                    <p className="text-text-secondary">No flagged content found</p>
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
                        <button
                            onClick={() => setShowDeleteConfirm(true)}
                            disabled={deletingVideo}
                            className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-semibold transition disabled:opacity-50"
                        >
                            {deletingVideo ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                                    Deleting...
                                </>
                            ) : (
                                "Delete Video (Auto-resolves Flags)"
                            )}
                        </button>
                    }
                >
                    {/* Right column content - Flags section */}
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                            <Flag className="w-5 h-5 text-red-400" />
                            Flags ({(groupedFlags[selectedContentId] || []).length})
                        </h3>
                    </div>

                    {/* Flag List */}
                    <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
                        {(groupedFlags[selectedContentId] || []).map((flag) => (
                            <div key={flag.flagId} className="bg-dark-sidebar rounded-lg p-4 border border-dark-border">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-sm font-semibold text-white">
                                        {flag.userName || "Anonymous"}
                                    </span>
                                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                        flag.status === "PENDING"
                                            ? "bg-yellow-900/30 text-yellow-300"
                                            : "bg-green-900/30 text-green-300"
                                    }`}>
                                        {flag.status}
                                    </span>
                                </div>
                                <p className="text-text-secondary text-sm mb-1">
                                    <span className="font-semibold text-white">Reason: </span>{flag.reason || "No reason provided"}
                                </p>
                                {flag.comment && (
                                    <p className="text-text-secondary text-sm mb-2">
                                        <span className="font-semibold text-white">Comment: </span>{flag.comment}
                                    </p>
                                )}
                                <p className="text-text-muted text-xs">
                                    {formatDate(flag.timestamp)}
                                </p>
                                {flag.resolution && (
                                    <div className="mt-2 pt-2 border-t border-dark-border">
                                        <p className="text-xs text-text-secondary">
                                            <span className="font-semibold">Resolution:</span> {flag.resolution}
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Resolve Flags Section */}
                    {statusFilter === "PENDING" && (
                        <div className="border-t border-dark-border pt-4">
                            <h4 className="text-sm font-semibold text-white mb-2">Resolve All Flags</h4>
                            <textarea
                                value={resolution}
                                onChange={(e) => setResolution(e.target.value)}
                                placeholder="Enter resolution notes..."
                                rows={3}
                                className="w-full px-3 py-2 bg-dark-sidebar border border-dark-border rounded text-white placeholder-text-secondary mb-2 focus:outline-none focus:border-cyan-accent transition resize-none"
                            />
                            <button
                                onClick={() => handleResolveAllFlags(selectedContentId)}
                                disabled={resolvingFlags || !resolution.trim()}
                                className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-semibold transition disabled:opacity-50"
                            >
                                {resolvingFlags ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                                        Resolving...
                                    </>
                                ) : (
                                    "Resolve All Flags"
                                )}
                            </button>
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
