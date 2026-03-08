import { useState, useEffect, useCallback } from "react";
import { getAuth } from "firebase/auth";
import { Flag, Play, X, Loader2, Tag as TagIcon, Plus } from "lucide-react";
import { showToast } from "./Toast";
import ConfirmModal from "./ConfirmModal";

const API_URL = import.meta.env.VITE_API_URL;

// Tag cache
const tagCache = new Map();
const tagPendingRequests = new Map();

async function fetchTagById(tagId) {
    if (tagCache.has(tagId)) {
        return tagCache.get(tagId);
    }

    if (tagPendingRequests.has(tagId)) {
        return tagPendingRequests.get(tagId);
    }

    const request = (async () => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/tags/${tagId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const data = await response.json();
                tagCache.set(tagId, data);
                return data;
            }
            return null;
        } catch (error) {
            console.error("Error fetching tag:", error);
            return null;
        } finally {
            tagPendingRequests.delete(tagId);
        }
    })();

    tagPendingRequests.set(tagId, request);
    return request;
}

function EditableTagPill({ tagId, onRemove, removing }) {
    const [tag, setTag] = useState(null);

    useEffect(() => {
        fetchTagById(tagId).then(setTag);
    }, [tagId]);

    if (!tag) return null;

    return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-cyan-900/30 text-cyan-400 rounded-full text-xs font-semibold border border-cyan-500/30">
            <TagIcon className="w-3 h-3" />
            #{tag.tagName}
            {onRemove && (
                <button
                    onClick={() => onRemove(tagId)}
                    disabled={removing}
                    className="ml-1 p-0.5 rounded-full hover:bg-cyan-800 text-cyan-300 hover:text-cyan-200 transition disabled:opacity-50"
                    title="Remove tag"
                >
                    <X className="w-3 h-3" />
                </button>
            )}
        </span>
    );
}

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

    // Tag management
    const [allTags, setAllTags] = useState([]);
    const [removingTag, setRemovingTag] = useState(null);
    const [addingTag, setAddingTag] = useState(false);
    const [showTagSelector, setShowTagSelector] = useState(false);
    const [tagSearchQuery, setTagSearchQuery] = useState("");

    useEffect(() => {
        fetchFlags();
    }, [statusFilter]);

    const fetchFlags = async () => {
        setLoading(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/admin/flags/by-content?status=${statusFilter}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setGroupedFlags(data || {});

                // Fetch video details for each contentId
                const contentIds = Object.keys(data || {});
                await fetchVideoDetails(contentIds);
            }
        } catch (error) {
            console.error("Error fetching flags:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchVideoDetails = async (contentIds) => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const videoData = {};
            for (const contentId of contentIds) {
                const response = await fetch(`${API_URL}/contents/${contentId}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                });

                if (response.ok) {
                    const data = await response.json();
                    videoData[contentId] = data;
                }
            }
            setVideos(videoData);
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
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const flags = groupedFlags[contentId] || [];

            for (const flag of flags) {
                if (flag.status === "PENDING") {
                    await fetch(`${API_URL}/admin/flags/${flag.flagId}/resolve`, {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({ resolution: resolution.trim() }),
                    });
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

    const fetchAllTags = useCallback(async () => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/tags/approved`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllTags(data || []);
            }
        } catch (error) {
            console.error("Error fetching tags:", error);
        }
    }, []);

    useEffect(() => {
        fetchAllTags();
    }, [fetchAllTags]);

    const handleRemoveTag = async (tagId) => {
        if (!selectedContentId) return;

        const video = videos[selectedContentId];
        if (!video) return;

        setRemovingTag(tagId);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${selectedContentId}/tags/${tagId}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const updatedTagIds = video.tagIds.filter(id => id !== tagId);
                setVideos({
                    ...videos,
                    [selectedContentId]: {
                        ...video,
                        tagIds: updatedTagIds
                    }
                });

                showToast("Tag removed successfully", "success");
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

        const video = videos[selectedContentId];
        if (!video) return;

        if (video.tagIds?.includes(tagId)) {
            showToast("Tag already added", "info");
            return;
        }

        setAddingTag(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${selectedContentId}/tags`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ tagId }),
            });

            if (response.ok) {
                const updatedTagIds = [...(video.tagIds || []), tagId];
                setVideos({
                    ...videos,
                    [selectedContentId]: {
                        ...video,
                        tagIds: updatedTagIds
                    }
                });

                showToast("Tag added successfully", "success");
                setShowTagSelector(false);
                setTagSearchQuery("");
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

    const handleDeleteVideo = async () => {
        setShowDeleteConfirm(false);
        setDeletingVideo(true);

        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${selectedContentId}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                // Remove from state
                setGroupedFlags(prev => {
                    const updated = { ...prev };
                    delete updated[selectedContentId];
                    return updated;
                });
                setVideos(prev => {
                    const updated = { ...prev };
                    delete updated[selectedContentId];
                    return updated;
                });

                setSelectedContentId(null);
                showToast("Video deleted and flags auto-resolved", "success");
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

    const getReasonBadge = (reason) => {
        const styles = {
            inappropriate: "bg-red-900/20 text-red-400 border-red-500",
            misclassified: "bg-yellow-900/20 text-yellow-400 border-yellow-500",
        };
        return styles[reason] || "bg-gray-900/20 text-gray-400 border-gray-500";
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-8">
                <Loader2 className="w-8 h-8 animate-spin text-cyan-accent" />
            </div>
        );
    }

    const contentIds = Object.keys(groupedFlags);
    const selectedFlags = selectedContentId ? groupedFlags[selectedContentId] : [];
    const selectedVideo = selectedContentId ? videos[selectedContentId] : null;

    return (
        <div className="p-8">
            <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">Flagged Content</h2>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="bg-dark-sidebar border border-dark-border text-white px-4 py-2 rounded cursor-pointer focus:outline-none focus:border-cyan-accent"
                >
                    <option value="PENDING">Pending</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="ALL">All</option>
                </select>
            </div>

            {contentIds.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                    <Flag className="w-16 h-16 text-text-secondary mb-4" />
                    <p className="text-text-secondary">No flagged content found</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {contentIds.map((contentId) => {
                        const flags = groupedFlags[contentId];
                        const video = videos[contentId];
                        const flagCount = flags.length;

                        return (
                            <div
                                key={contentId}
                                className="bg-dark-sidebar border border-dark-border rounded-lg overflow-hidden hover:border-red-500 transition cursor-pointer relative"
                                onClick={() => setSelectedContentId(contentId)}
                            >
                                <div className="absolute top-2 right-2 z-10">
                                    <span className="px-2 py-1 bg-red-600 text-white rounded-full text-xs font-bold flex items-center gap-1">
                                        <Flag className="w-3 h-3" />
                                        {flagCount}
                                    </span>
                                </div>

                                <div className="aspect-video bg-black flex items-center justify-center">
                                    {video?.url ? (
                                        <video src={video.url} className="w-full h-full object-cover" />
                                    ) : (
                                        <Play className="w-12 h-12 text-text-secondary" />
                                    )}
                                </div>
                                <div className="p-3">
                                    <h4 className="font-semibold text-white line-clamp-2 mb-1">
                                        {video?.contentName || "Untitled Video"}
                                    </h4>
                                    <p className="text-xs text-text-secondary">
                                        {flagCount} report{flagCount !== 1 ? "s" : ""}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Detail Modal */}
            {selectedContentId && selectedVideo && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                    <div className="bg-dark-sidebar border border-dark-border rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-4 border-b border-dark-border">
                            <h2 className="text-xl font-bold text-white">Flagged Video Details</h2>
                            <button
                                onClick={() => setSelectedContentId(null)}
                                className="text-text-secondary hover:text-white transition"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-6">
                            {/* Left: Video + Details */}
                            <div>
                                <div className="aspect-video bg-black mb-4">
                                    {selectedVideo.url ? (
                                        <video src={selectedVideo.url} controls className="w-full h-full" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-text-secondary">
                                            <Play className="w-16 h-16" />
                                        </div>
                                    )}
                                </div>

                                <h3 className="text-xl font-bold text-white mb-3">
                                    {selectedVideo.contentName || "Untitled Video"}
                                </h3>

                                {selectedVideo.contentDesc && (
                                    <div className="mb-4">
                                        <h4 className="text-sm font-semibold text-text-secondary mb-1">Description</h4>
                                        <p className="text-white text-sm">{selectedVideo.contentDesc}</p>
                                    </div>
                                )}

                                <div className="mb-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <h4 className="text-sm font-semibold text-text-secondary">Tags</h4>
                                        <button
                                            onClick={() => setShowTagSelector(!showTagSelector)}
                                            className="flex items-center gap-1 px-2 py-1 text-xs bg-cyan-600 hover:bg-cyan-700 text-white rounded transition"
                                        >
                                            <Plus className="w-3 h-3" />
                                            Add Tag
                                        </button>
                                    </div>

                                    {selectedVideo.tagIds && selectedVideo.tagIds.length > 0 ? (
                                        <div className="flex flex-wrap gap-2 mb-3">
                                            {selectedVideo.tagIds.map((tagId) => (
                                                <EditableTagPill
                                                    key={tagId}
                                                    tagId={tagId}
                                                    onRemove={handleRemoveTag}
                                                    removing={removingTag === tagId}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-text-secondary text-sm mb-3">No tags added yet</p>
                                    )}

                                    {showTagSelector && (
                                        <div className="mt-3 p-3 bg-dark-card border border-dark-border rounded">
                                            <input
                                                type="text"
                                                placeholder="Search tags..."
                                                value={tagSearchQuery}
                                                onChange={(e) => setTagSearchQuery(e.target.value)}
                                                className="w-full px-3 py-2 bg-dark-sidebar border border-dark-border rounded text-white placeholder-text-secondary mb-2"
                                            />
                                            <div className="max-h-48 overflow-y-auto space-y-1">
                                                {allTags
                                                    .filter(tag =>
                                                        tag.tagName.toLowerCase().includes(tagSearchQuery.toLowerCase()) &&
                                                        !selectedVideo.tagIds?.includes(tag.tagId)
                                                    )
                                                    .map(tag => (
                                                        <button
                                                            key={tag.tagId}
                                                            onClick={() => handleAddTag(tag.tagId)}
                                                            disabled={addingTag}
                                                            className="w-full text-left px-3 py-2 text-white hover:bg-dark-hover rounded transition disabled:opacity-50"
                                                        >
                                                            <TagIcon className="w-3 h-3 inline mr-2" />
                                                            {tag.tagName}
                                                        </button>
                                                    ))}
                                                {allTags.filter(tag =>
                                                    tag.tagName.toLowerCase().includes(tagSearchQuery.toLowerCase()) &&
                                                    !selectedVideo.tagIds?.includes(tag.tagId)
                                                ).length === 0 && (
                                                    <p className="text-text-secondary text-sm text-center py-2">
                                                        {tagSearchQuery ? "No matching tags found" : "All approved tags already added"}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={() => setShowDeleteConfirm(true)}
                                    disabled={deletingVideo}
                                    className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-semibold transition disabled:opacity-50 mb-4"
                                >
                                    {deletingVideo ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                                            Deleting...
                                        </>
                                    ) : (
                                        "Delete Video"
                                    )}
                                </button>
                            </div>

                            {/* Right: Reports */}
                            <div>
                                <h3 className="text-lg font-bold text-white mb-3">
                                    Reports ({selectedFlags.length})
                                </h3>

                                <div className="space-y-3 mb-4 max-h-96 overflow-y-auto">
                                    {selectedFlags.map((flag) => (
                                        <div
                                            key={flag.flagId}
                                            className="bg-dark-bg border border-dark-border rounded-lg p-3"
                                        >
                                            <div className="flex items-start justify-between mb-2">
                                                <div>
                                                    <p className="text-white font-medium">{flag.userName}</p>
                                                    <p className="text-xs text-text-secondary">{flag.userEmail}</p>
                                                </div>
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${getReasonBadge(
                                                        flag.reason
                                                    )}`}
                                                >
                                                    {flag.reason}
                                                </span>
                                            </div>

                                            {flag.comment && (
                                                <p className="text-sm text-white bg-dark-sidebar p-2 rounded mb-2">
                                                    {flag.comment}
                                                </p>
                                            )}

                                            <p className="text-xs text-text-secondary">
                                                {new Date(flag.submittedAt).toLocaleString()}
                                            </p>

                                            {flag.status === "RESOLVED" && (
                                                <div className="mt-2 pt-2 border-t border-dark-border">
                                                    <p className="text-xs text-green-400">✓ Resolved</p>
                                                    {flag.resolution && (
                                                        <p className="text-xs text-text-secondary mt-1">
                                                            {flag.resolution}
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                {/* Resolution Form */}
                                <div className="bg-dark-bg border border-dark-border rounded-lg p-4">
                                    <h4 className="text-white font-semibold mb-2">Resolve All Flags</h4>
                                    <textarea
                                        value={resolution}
                                        onChange={(e) => setResolution(e.target.value)}
                                        placeholder="Describe the action taken..."
                                        className="w-full bg-dark-sidebar border border-dark-border rounded px-3 py-2 text-white placeholder-text-secondary resize-none focus:outline-none focus:border-cyan-accent mb-3"
                                        rows="3"
                                    />
                                    <button
                                        onClick={() => handleResolveAllFlags(selectedContentId)}
                                        disabled={resolvingFlags}
                                        className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-semibold transition disabled:opacity-50"
                                    >
                                        {resolvingFlags ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                                                Resolving...
                                            </>
                                        ) : (
                                            "Mark All as Resolved"
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={showDeleteConfirm}
                title="Delete Video?"
                message="This will soft delete the video, remove it from the platform, and auto-resolve all pending flags for this content."
                onConfirm={handleDeleteVideo}
                onCancel={() => setShowDeleteConfirm(false)}
                confirmText="Delete"
                variant="danger"
            />
        </div>
    );
}
