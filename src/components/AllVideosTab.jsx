import { useState, useEffect } from "react";
import { getAuth } from "firebase/auth";
import { Play, Eye, Filter, Loader2 } from "lucide-react";
import { showToast } from "./Toast";
import ConfirmModal from "./ConfirmModal";
import EditableTagPill from "./tags/EditableTagPill";
import VideoDetailModal from "./moderation/VideoDetailModal";
import { useVideoTagManagement } from "../hooks/useVideoTagManagement";
import { useVideoActions } from "../hooks/useVideoActions";
import { getStatusBadge } from "../utils/videoHelpers";

const API_URL = import.meta.env.VITE_API_URL;

export default function AllVideosTab() {
    const [videos, setVideos] = useState([]);
    const [filteredVideos, setFilteredVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
    const [showHardDeleteConfirm, setShowHardDeleteConfirm] = useState(false);
    const [userRole, setUserRole] = useState(null);

    // Filters
    const [statusFilter, setStatusFilter] = useState("APPROVED");
    const [deletedFilter, setDeletedFilter] = useState("active");
    const [searchQuery, setSearchQuery] = useState("");

    // Tag management hook
    const tagManagement = useVideoTagManagement(
        selectedVideo?.contentId,
        selectedVideo?.tagIds || [],
        () => {
            fetchAllVideos().then(() => {
                // Update selected video with latest data
                if (selectedVideo) {
                    const updated = videos.find(v => v.contentId === selectedVideo.contentId);
                    if (updated) setSelectedVideo(updated);
                }
            });
        }
    );

    // Video actions hook
    const {
        handleDelete,
        handleRestore,
        handleHardDelete,
        deleting,
        restoring,
        hardDeleting,
    } = useVideoActions(
        selectedVideo?.contentId,
        () => {
            setSelectedVideo(null);
            setShowDeleteConfirm(false);
            setShowRestoreConfirm(false);
            setShowHardDeleteConfirm(false);
            fetchAllVideos();
        }
    );

    useEffect(() => {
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
            showToast("Failed to load videos", "error");
        } finally {
            setLoading(false);
        }
    };

    const applyFilters = () => {
        let filtered = [...videos];

        if (statusFilter !== "ALL") {
            filtered = filtered.filter(v => v.status === statusFilter);
        }

        if (deletedFilter === "active") {
            filtered = filtered.filter(v => !v.isDeleted);
        } else if (deletedFilter === "deleted") {
            filtered = filtered.filter(v => v.isDeleted);
        }

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(v =>
                v.contentName?.toLowerCase().includes(query) ||
                v.contentDesc?.toLowerCase().includes(query)
            );
        }

        setFilteredVideos(filtered);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-cyan-accent" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Filters */}
            <div className="bg-dark-card rounded-lg border border-dark-border p-4">
                <div className="flex items-center gap-2 mb-4">
                    <Filter className="w-5 h-5 text-cyan-accent" />
                    <h3 className="text-lg font-semibold text-white">Filters</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                            Status
                        </label>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full px-3 py-2 bg-dark-sidebar border border-dark-border rounded text-white focus:outline-none focus:border-cyan-accent transition"
                        >
                            <option value="ALL">All</option>
                            <option value="PENDING">Pending</option>
                            <option value="APPROVED">Approved</option>
                            <option value="DENIED">Denied</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                            Deletion State
                        </label>
                        <select
                            value={deletedFilter}
                            onChange={(e) => setDeletedFilter(e.target.value)}
                            className="w-full px-3 py-2 bg-dark-sidebar border border-dark-border rounded text-white focus:outline-none focus:border-cyan-accent transition"
                        >
                            <option value="all">All</option>
                            <option value="active">Active Only</option>
                            <option value="deleted">Deleted Only</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                            Search
                        </label>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search videos..."
                            className="w-full px-3 py-2 bg-dark-sidebar border border-dark-border rounded text-white placeholder-text-secondary focus:outline-none focus:border-cyan-accent transition"
                        />
                    </div>
                </div>

                <div className="mt-4 text-sm text-text-secondary">
                    Showing {filteredVideos.length} of {videos.length} videos
                </div>
            </div>

            {/* Video Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredVideos.map((video) => {
                    const statusBadge = getStatusBadge(video.status);

                    return (
                        <div
                            key={video.contentId}
                            onClick={() => setSelectedVideo(video)}
                            className="bg-dark-card rounded-lg border border-dark-border overflow-hidden cursor-pointer hover:border-cyan-accent transition group"
                        >
                            <div className="relative aspect-[9/16] bg-dark-bg">
                                {video.thumbnailUrl ? (
                                    <img
                                        src={video.thumbnailUrl}
                                        alt={video.contentName}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Play className="w-12 h-12 text-text-muted" />
                                    </div>
                                )}
                                <div className="absolute top-2 right-2 flex flex-col gap-1">
                                    <span className={`px-2 py-1 rounded text-xs font-semibold border ${statusBadge.className}`}>
                                        {statusBadge.text}
                                    </span>
                                    {video.isDeleted && (
                                        <span className="px-2 py-1 bg-red-900/30 border-red-600 text-red-300 rounded text-xs font-semibold border">
                                            Deleted
                                        </span>
                                    )}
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

            {filteredVideos.length === 0 && (
                <div className="text-center py-12">
                    <Eye className="w-12 h-12 text-text-muted mx-auto mb-4" />
                    <p className="text-text-secondary">No videos found</p>
                </div>
            )}

            {/* Video Detail Modal */}
            {selectedVideo && (
                <VideoDetailModal
                    video={selectedVideo}
                    onClose={() => setSelectedVideo(null)}
                    variant="single"
                    showTagManagement={true}
                    tagManagement={{
                        onRemove: tagManagement.handleRemoveTag,
                        onAdd: tagManagement.handleAddTag,
                        removingTag: tagManagement.removingTag,
                        adding: tagManagement.addingTag,
                        showSelector: tagManagement.showTagSelector,
                        setShowSelector: tagManagement.setShowTagSelector,
                    }}
                    actions={
                        !selectedVideo.isDeleted ? (
                            <button
                                onClick={() => setShowDeleteConfirm(true)}
                                disabled={deleting}
                                className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-semibold transition disabled:opacity-50"
                            >
                                {deleting ? (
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
                                    disabled={restoring}
                                    className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-semibold transition disabled:opacity-50"
                                >
                                    {restoring ? (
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
                                        disabled={hardDeleting}
                                        className="w-full px-4 py-2 bg-red-900 hover:bg-red-950 text-white rounded font-semibold transition disabled:opacity-50 border border-red-700"
                                    >
                                        {hardDeleting ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                                                Permanently Deleting...
                                            </>
                                        ) : (
                                            "Permanently Delete"
                                        )}
                                    </button>
                                )}
                            </div>
                        )
                    }
                />
            )}

            {/* Confirm Modals */}
            <ConfirmModal
                isOpen={showDeleteConfirm}
                title="Delete Video"
                message="Are you sure you want to delete this video? It will be marked as deleted and all associated flags will be auto-resolved."
                onConfirm={handleDelete}
                onCancel={() => setShowDeleteConfirm(false)}
                confirmText="Delete"
                variant="danger"
            />

            <ConfirmModal
                isOpen={showRestoreConfirm}
                title="Restore Video"
                message="Are you sure you want to restore this video? It will be visible again."
                onConfirm={handleRestore}
                onCancel={() => setShowRestoreConfirm(false)}
                confirmText="Restore"
                variant="primary"
            />

            <ConfirmModal
                isOpen={showHardDeleteConfirm}
                title="Permanently Delete Video"
                message="WARNING: This will PERMANENTLY delete this video and cannot be undone. All data will be lost forever."
                onConfirm={handleHardDelete}
                onCancel={() => setShowHardDeleteConfirm(false)}
                confirmText="Permanently Delete"
                variant="danger"
            />
        </div>
    );
}
