import { useState, useEffect, useCallback } from "react";
import { getAuth } from "firebase/auth";
import { Play, Eye, Filter, X, Loader2, Tag as TagIcon, User, Calendar, Plus } from "lucide-react";
import { showToast } from "./Toast";
import ConfirmModal from "./ConfirmModal";

const API_URL = import.meta.env.VITE_API_URL;

// Tag cache (shared with VideoReviewPage)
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

export default function AllVideosTab() {
    const [videos, setVideos] = useState([]);
    const [filteredVideos, setFilteredVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [deletingVideo, setDeletingVideo] = useState(false);
    const [restoringVideo, setRestoringVideo] = useState(false);
    const [hardDeletingVideo, setHardDeletingVideo] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
    const [showHardDeleteConfirm, setShowHardDeleteConfirm] = useState(false);
    const [userRole, setUserRole] = useState(null);

    // Filters
    const [statusFilter, setStatusFilter] = useState("APPROVED");
    const [deletedFilter, setDeletedFilter] = useState("active");
    const [searchQuery, setSearchQuery] = useState("");

    // Tag management
    const [allTags, setAllTags] = useState([]);
    const [removingTag, setRemovingTag] = useState(null);
    const [addingTag, setAddingTag] = useState(false);
    const [showTagSelector, setShowTagSelector] = useState(false);
    const [tagSearchQuery, setTagSearchQuery] = useState("");

    useEffect(() => {
        // Get user role
        const auth = getAuth();
        auth.currentUser?.getIdTokenResult().then(result => {
            setUserRole(result.claims.role);
        });
        fetchAllVideos();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [videos, statusFilter, deletedFilter, searchQuery]);

    const fetchAllVideos = async () => {
        setLoading(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/admin/all-contents`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const data = await response.json();
                setVideos(data || []);
            }
        } catch (error) {
            console.error("Error fetching videos:", error);
        } finally {
            setLoading(false);
        }
    };

    const applyFilters = () => {
        let filtered = [...videos];

        // Status filter
        if (statusFilter !== "ALL") {
            filtered = filtered.filter(v => v.status === statusFilter);
        }

        // Deleted filter
        if (deletedFilter === "active") {
            filtered = filtered.filter(v => !v.isDeleted);
        } else if (deletedFilter === "deleted") {
            filtered = filtered.filter(v => v.isDeleted);
        }

        // Search query
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(v =>
                v.contentName?.toLowerCase().includes(query) ||
                v.contentDesc?.toLowerCase().includes(query)
            );
        }

        setFilteredVideos(filtered);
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
        if (!selectedVideo) return;

        setRemovingTag(tagId);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${selectedVideo.contentId}/tags/${tagId}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const updatedTagIds = selectedVideo.tagIds.filter(id => id !== tagId);
                setSelectedVideo({
                    ...selectedVideo,
                    tagIds: updatedTagIds
                });

                setVideos(videos.map(v =>
                    v.contentId === selectedVideo.contentId
                        ? { ...v, tagIds: updatedTagIds }
                        : v
                ));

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
        if (!selectedVideo) return;

        if (selectedVideo.tagIds?.includes(tagId)) {
            showToast("Tag already added", "info");
            return;
        }

        setAddingTag(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${selectedVideo.contentId}/tags`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ tagId }),
            });

            if (response.ok) {
                const updatedTagIds = [...(selectedVideo.tagIds || []), tagId];
                setSelectedVideo({
                    ...selectedVideo,
                    tagIds: updatedTagIds
                });

                setVideos(videos.map(v =>
                    v.contentId === selectedVideo.contentId
                        ? { ...v, tagIds: updatedTagIds }
                        : v
                ));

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

            const response = await fetch(`${API_URL}/contents/${selectedVideo.contentId}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                setSelectedVideo(null);
                fetchAllVideos();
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

    const handleRestoreVideo = async () => {
        setShowRestoreConfirm(false);
        setRestoringVideo(true);

        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${selectedVideo.contentId}/restore`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                setSelectedVideo(null);
                fetchAllVideos();
                showToast("Video restored successfully", "success");
            } else {
                showToast("Failed to restore video", "error");
            }
        } catch (error) {
            console.error("Error restoring video:", error);
            showToast("Failed to restore video", "error");
        } finally {
            setRestoringVideo(false);
        }
    };

    const handleHardDeleteVideo = async () => {
        setShowHardDeleteConfirm(false);
        setHardDeletingVideo(true);

        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/admin/${selectedVideo.contentId}/hard-delete`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                setSelectedVideo(null);
                fetchAllVideos();
                showToast("Video permanently deleted", "success");
            } else {
                showToast("Failed to permanently delete video", "error");
            }
        } catch (error) {
            console.error("Error hard deleting video:", error);
            showToast("Failed to permanently delete video", "error");
        } finally {
            setHardDeletingVideo(false);
        }
    };

    const getStatusBadge = (status) => {
        const styles = {
            PENDING: "bg-yellow-900/20 text-yellow-400 border-yellow-500",
            APPROVED: "bg-green-900/20 text-green-400 border-green-500",
            DENIED: "bg-red-900/20 text-red-400 border-red-500",
        };
        return styles[status] || "bg-gray-900/20 text-gray-400 border-gray-500";
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="w-8 h-8 animate-spin text-cyan-accent" />
            </div>
        );
    }

    return (
        <div className="p-8">
            {/* Filters */}
            <div className="mb-6 bg-dark-sidebar border border-dark-border rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                    <Filter className="w-4 h-4 text-text-secondary" />
                    <h3 className="font-semibold text-white">Filters</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Status */}
                    <div>
                        <label className="block text-sm text-text-secondary mb-1">Status</label>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full bg-dark-bg border border-dark-border text-white px-3 py-2 rounded cursor-pointer focus:outline-none focus:border-cyan-accent"
                        >
                            <option value="ALL">All</option>
                            <option value="PENDING">Pending</option>
                            <option value="APPROVED">Approved</option>
                            <option value="DENIED">Denied</option>
                        </select>
                    </div>

                    {/* Deleted */}
                    <div>
                        <label className="block text-sm text-text-secondary mb-1">Deletion State</label>
                        <select
                            value={deletedFilter}
                            onChange={(e) => setDeletedFilter(e.target.value)}
                            className="w-full bg-dark-bg border border-dark-border text-white px-3 py-2 rounded cursor-pointer focus:outline-none focus:border-cyan-accent"
                        >
                            <option value="all">All</option>
                            <option value="active">Active</option>
                            <option value="deleted">Deleted</option>
                        </select>
                    </div>

                    {/* Search */}
                    <div>
                        <label className="block text-sm text-text-secondary mb-1">Search</label>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by name..."
                            className="w-full bg-dark-bg border border-dark-border text-white px-3 py-2 rounded focus:outline-none focus:border-cyan-accent placeholder-text-secondary"
                        />
                    </div>
                </div>

                <div className="mt-3 text-sm text-text-secondary">
                    Showing {filteredVideos.length} of {videos.length} videos
                </div>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredVideos.length === 0 ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-12">
                        <Play className="w-16 h-16 text-text-secondary mb-4" />
                        <p className="text-text-secondary">No videos match your filters</p>
                    </div>
                ) : (
                    filteredVideos.map((video) => (
                        <div
                            key={video.contentId}
                            className="bg-dark-sidebar border border-dark-border rounded-lg overflow-hidden hover:border-cyan-accent transition cursor-pointer"
                            onClick={() => setSelectedVideo(video)}
                        >
                            <div className="aspect-video bg-black flex items-center justify-center">
                                {video.url ? (
                                    <video src={video.url} className="w-full h-full object-cover" />
                                ) : (
                                    <Play className="w-12 h-12 text-text-secondary" />
                                )}
                            </div>
                            <div className="p-3">
                                <h4 className="font-semibold text-white line-clamp-1 mb-2">
                                    {video.contentName || "Untitled"}
                                </h4>
                                <div className="flex gap-2 mb-2">
                                    <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${getStatusBadge(video.status)}`}>
                                        {video.status}
                                    </span>
                                    {video.isDeleted && (
                                        <span className="px-2 py-0.5 rounded text-xs font-semibold border bg-red-900/20 text-red-400 border-red-500">
                                            Deleted
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Detail Modal */}
            {selectedVideo && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                    <div className="bg-dark-sidebar border border-dark-border rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-4 border-b border-dark-border">
                            <h2 className="text-xl font-bold text-white">Video Details</h2>
                            <button
                                onClick={() => setSelectedVideo(null)}
                                className="text-text-secondary hover:text-white transition"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="aspect-video bg-black">
                            {selectedVideo.url ? (
                                <video src={selectedVideo.url} controls className="w-full h-full" autoPlay />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-text-secondary">
                                    <Play className="w-16 h-16" />
                                </div>
                            )}
                        </div>

                        <div className="p-6">
                            <h3 className="text-2xl font-bold text-white mb-4">
                                {selectedVideo.contentName || "Untitled Video"}
                            </h3>

                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div>
                                    <p className="text-sm text-text-secondary">Status</p>
                                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold border ${getStatusBadge(selectedVideo.status)}`}>
                                        {selectedVideo.status}
                                    </span>
                                </div>
                                {selectedVideo.isDeleted && (
                                    <div>
                                        <p className="text-sm text-text-secondary">Deletion State</p>
                                        <p className="text-red-400">Deleted</p>
                                    </div>
                                )}
                            </div>

                            {selectedVideo.contentDesc && (
                                <div className="mb-4">
                                    <h4 className="text-sm font-semibold text-text-secondary mb-1">Description</h4>
                                    <p className="text-white">{selectedVideo.contentDesc}</p>
                                </div>
                            )}

                            <div className="mb-6">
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

                            <div className="pt-4 border-t border-dark-border">
                                {!selectedVideo.isDeleted ? (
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
                                            "Delete Video"
                                        )}
                                    </button>
                                ) : (
                                    <div className="flex flex-col gap-2">
                                        <button
                                            onClick={() => setShowRestoreConfirm(true)}
                                            disabled={restoringVideo}
                                            className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-semibold transition disabled:opacity-50"
                                        >
                                            {restoringVideo ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                                                    Restoring...
                                                </>
                                            ) : (
                                                "Restore Video"
                                            )}
                                        </button>

                                        {userRole === "ADMIN" && (
                                            <button
                                                onClick={() => setShowHardDeleteConfirm(true)}
                                                disabled={hardDeletingVideo}
                                                className="w-full px-4 py-2 bg-red-900 hover:bg-red-950 text-white rounded font-semibold transition disabled:opacity-50 border border-red-700"
                                            >
                                                {hardDeletingVideo ? (
                                                    <>
                                                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                                                        Permanently Deleting...
                                                    </>
                                                ) : (
                                                    "Permanently Delete (ADMIN)"
                                                )}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={showDeleteConfirm}
                title="Delete Video?"
                message="This will soft delete the video, remove it from the platform, and auto-resolve all pending flags."
                onConfirm={handleDeleteVideo}
                onCancel={() => setShowDeleteConfirm(false)}
                confirmText="Delete"
                variant="danger"
            />

            <ConfirmModal
                isOpen={showRestoreConfirm}
                title="Restore Video?"
                message="This will restore the video and make it visible on the platform again."
                onConfirm={handleRestoreVideo}
                onCancel={() => setShowRestoreConfirm(false)}
                confirmText="Restore"
                variant="primary"
            />

            <ConfirmModal
                isOpen={showHardDeleteConfirm}
                title="PERMANENT DELETION"
                message="This will PERMANENTLY delete the video from the database and S3 storage. This action CANNOT be undone. Are you absolutely sure?"
                onConfirm={handleHardDeleteVideo}
                onCancel={() => setShowHardDeleteConfirm(false)}
                confirmText="Permanently Delete"
                variant="danger"
            />
        </div>
    );
}
