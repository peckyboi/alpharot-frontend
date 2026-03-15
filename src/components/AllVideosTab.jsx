import { useState, useEffect, useCallback } from "react";
import { getAuth } from "firebase/auth";
import { Play, Eye, Filter } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/retroui/Button";
import { Card } from "@/components/retroui/Card";
import { Loader } from "@/components/retroui/Loader";
import { Select } from "@/components/retroui/Select";
import ConfirmModal from "./ConfirmModal";
import VideoDetailModal from "./moderation/VideoDetailModal";
import DraggableTagManagement from "./tags/DraggableTagManagement";
import { getStatusBadge } from "../utils/videoHelpers";
import {
    getAllContents,
    deleteContent,
    restoreContent,
    hardDeleteContent,
    addTagToContent,
    removeTagFromContent
} from "../services/contentService";
import { getApprovedTags } from "../services/tagService";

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

    // Action states
    const [deleting, setDeleting] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [hardDeleting, setHardDeleting] = useState(false);

    // Tag management states
    const [removingTag, setRemovingTag] = useState(null);
    const [addingTag, setAddingTag] = useState(false);
    const [allTags, setAllTags] = useState([]);
    const [isDragging, setIsDragging] = useState(false);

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
        const auth = getAuth();
        auth.currentUser?.getIdTokenResult().then(result => {
            setUserRole(result.claims.role);
        });
        fetchAllVideos();
        fetchAllTags();
    }, [fetchAllTags]);

    useEffect(() => {
        applyFilters();
    }, [videos, statusFilter, deletedFilter, searchQuery]);

    const fetchAllVideos = async () => {
        setLoading(true);
        try {
            const response = await getAllContents();
            if (response.status === 200) {
                setVideos(response.data || []);
            }
        } catch (error) {
            console.error("Error fetching videos:", error);
            toast.error("Failed to load videos");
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

    const handleDelete = async () => {
        if (!selectedVideo) return;

        setDeleting(true);
        try {
            const response = await deleteContent(selectedVideo.contentId);
            if (response.status === 200) {
                toast.success("Video deleted successfully");
                setSelectedVideo(null);
                setShowDeleteConfirm(false);
                fetchAllVideos();
            } else {
                toast.error("Failed to delete video");
            }
        } catch (error) {
            console.error("Error deleting video:", error);
            toast.error("Failed to delete video");
        } finally {
            setDeleting(false);
        }
    };

    const handleRestore = async () => {
        if (!selectedVideo) return;

        setRestoring(true);
        try {
            const response = await restoreContent(selectedVideo.contentId);
            if (response.status === 200) {
                toast.success("Video restored successfully");
                setSelectedVideo(null);
                setShowRestoreConfirm(false);
                fetchAllVideos();
            } else {
                toast.error("Failed to restore video");
            }
        } catch (error) {
            console.error("Error restoring video:", error);
            toast.error("Failed to restore video");
        } finally {
            setRestoring(false);
        }
    };

    const handleHardDelete = async () => {
        if (!selectedVideo) return;

        setHardDeleting(true);
        try {
            const response = await hardDeleteContent(selectedVideo.contentId);
            if (response.status === 200) {
                toast.success("Video permanently deleted");
                setSelectedVideo(null);
                setShowHardDeleteConfirm(false);
                fetchAllVideos();
            } else {
                toast.error("Failed to permanently delete video");
            }
        } catch (error) {
            console.error("Error permanently deleting video:", error);
            toast.error("Failed to permanently delete video");
        } finally {
            setHardDeleting(false);
        }
    };

    const handleRemoveTag = async (tagId) => {
        if (!selectedVideo) return;

        setRemovingTag(tagId);
        try {
            const response = await removeTagFromContent(selectedVideo.contentId, tagId);
            if (response.status === 200) {
                toast.success("Tag removed successfully");
                fetchAllVideos();
                const updatedTagIds = selectedVideo.tagIds?.filter(id => id !== tagId) || [];
                setSelectedVideo({ ...selectedVideo, tagIds: updatedTagIds });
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
        if (!selectedVideo) return;

        setAddingTag(true);
        try {
            const response = await addTagToContent(selectedVideo.contentId, tagId);
            if (response.status === 200) {
                toast.success("Tag added successfully");
                fetchAllVideos();
                const updatedTagIds = [...(selectedVideo.tagIds || []), tagId];
                setSelectedVideo({ ...selectedVideo, tagIds: updatedTagIds });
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

    return (
        <div className="space-y-6">
            {/* Filters */}
            <Card className="w-full rounded-lg border-2 border-black p-4">
                <div className="flex items-center gap-2 mb-4">
                    <Filter className="w-5 h-5 text-foreground" />
                    <h3 className="text-lg font-semibold text-foreground">Filters</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-2">Status</label>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <Select.Trigger className="w-full">
                                <Select.Value />
                            </Select.Trigger>
                            <Select.Content>
                                <Select.Item value="ALL">All</Select.Item>
                                <Select.Item value="PENDING">Pending</Select.Item>
                                <Select.Item value="APPROVED">Approved</Select.Item>
                                <Select.Item value="DENIED">Denied</Select.Item>
                            </Select.Content>
                        </Select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-2">Deletion State</label>
                        <Select value={deletedFilter} onValueChange={setDeletedFilter}>
                            <Select.Trigger className="w-full">
                                <Select.Value />
                            </Select.Trigger>
                            <Select.Content>
                                <Select.Item value="all">All</Select.Item>
                                <Select.Item value="active">Active Only</Select.Item>
                                <Select.Item value="deleted">Deleted Only</Select.Item>
                            </Select.Content>
                        </Select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-2">Search</label>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search videos..."
                            className="w-full px-3 py-2 bg-background border-2 border-black rounded text-foreground placeholder:text-muted-foreground focus:outline-none h-10"
                        />
                    </div>
                </div>

                <div className="mt-4 text-sm text-muted-foreground">
                    Showing {filteredVideos.length} of {videos.length} videos
                </div>
            </Card>

            {/* Video Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredVideos.map((video) => {
                    const statusBadge = getStatusBadge(video.status);

                    return (
                        <Card
                            key={video.contentId}
                            onClick={() => setSelectedVideo(video)}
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
                                    {video.isDeleted && (
                                        <span className="px-2 py-1 bg-red-100 border border-red-600 text-red-800 rounded text-xs font-semibold">
                                            Deleted
                                        </span>
                                    )}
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

            {filteredVideos.length === 0 && (
                <div className="text-center py-12">
                    <Eye className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No videos found</p>
                </div>
            )}

            {/* Video Detail Modal */}
            {selectedVideo && (
                <VideoDetailModal
                    video={selectedVideo}
                    onClose={() => setSelectedVideo(null)}
                    variant="single"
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
                        !selectedVideo.isDeleted ? (
                            <Button
                                onClick={() => setShowDeleteConfirm(true)}
                                disabled={deleting}
                                className="w-full bg-red-600 hover:bg-red-700 border-red-800 text-white justify-center"
                            >
                                {deleting ? (
                                    <><Loader size="sm" variant="outline" className="mr-2 [&>div]:border-white" />Deleting...</>
                                ) : (
                                    "Delete Video"
                                )}
                            </Button>
                        ) : (
                            <div className="flex flex-col gap-2">
                                <Button
                                    onClick={() => setShowRestoreConfirm(true)}
                                    disabled={restoring}
                                    className="w-full bg-green-600 hover:bg-green-700 border-green-800 text-white justify-center"
                                >
                                    {restoring ? (
                                        <><Loader size="sm" variant="outline" className="mr-2 [&>div]:border-white" />Restoring...</>
                                    ) : (
                                        "Restore Video"
                                    )}
                                </Button>

                                {userRole === "ADMIN" && (
                                    <Button
                                        onClick={() => setShowHardDeleteConfirm(true)}
                                        disabled={hardDeleting}
                                        className="w-full bg-red-900 hover:bg-red-950 border-red-950 text-white justify-center"
                                    >
                                        {hardDeleting ? (
                                            <><Loader size="sm" variant="outline" className="mr-2 [&>div]:border-white" />Permanently Deleting...</>
                                        ) : (
                                            "Permanently Delete"
                                        )}
                                    </Button>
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
