import { useState, useEffect, useCallback } from "react";
import { Bot, Play, Check, X } from "lucide-react";
import EditableTagPill from "./tags/EditableTagPill";
import { toast } from "sonner";
import { Button } from "@/components/retroui/Button";
import { Card } from "@/components/retroui/Card";
import { Loader } from "@/components/retroui/Loader";
import { Text } from "@/components/retroui/Text";
import VideoDetailModal from "./moderation/VideoDetailModal";
import DraggableTagManagement from "./tags/DraggableTagManagement";
import { unmarkAsAI, deleteContent, addTagToContent, removeTagFromContent, getAIContents } from "../services/contentService";
import { getApprovedTags } from "../services/tagService";

export default function AISlopTab() {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedVideo, setSelectedVideo] = useState(null);

    // Action states
    const [resolving, setResolving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteReason, setDeleteReason] = useState("");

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

    const fetchVideos = async () => {
        setLoading(true);
        try {
            const response = await getAIContents();

            if (response.status === 200) {
                setVideos(response.data || []);
            }
        } catch (error) {
            console.error("Error fetching videos:", error);
            toast.error("Failed to load AI content");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVideos();
        fetchAllTags();
    }, [fetchAllTags]);

    const handleUnmarkAsAI = async () => {
        if (!selectedVideo) return;

        setResolving(true);
        try {
            const response = await unmarkAsAI(selectedVideo.contentId);

            if (response.status === 200) {
                toast.success("Video unmarked as AI");
                setSelectedVideo(null);
                fetchVideos();
            } else {
                toast.error("Failed to unmark video");
            }
        } catch (error) {
            console.error("Error unmarking video:", error);
            toast.error("Failed to unmark video");
        } finally {
            setResolving(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedVideo || !deleteReason.trim()) {
            toast.error("Please provide a reason for deletion");
            return;
        }

        setDeleting(true);
        try {
            const response = await deleteContent(selectedVideo.contentId, deleteReason.trim());

            if (response.status === 200) {
                toast.success("AI slop video deleted");
                setSelectedVideo(null);
                setShowDeleteModal(false);
                setDeleteReason("");
                fetchVideos();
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

    const handleRemoveTag = async (tagId) => {
        if (!selectedVideo) return;

        setRemovingTag(tagId);
        try {
            const response = await removeTagFromContent(selectedVideo.contentId, tagId);

            if (response.status === 200) {
                toast.success("Tag removed successfully");
                const updatedTagIds = selectedVideo.tagIds?.filter(id => id !== tagId) || [];
                setSelectedVideo({ ...selectedVideo, tagIds: updatedTagIds });
                setVideos(prev => prev.map(v =>
                    v.contentId === selectedVideo.contentId
                        ? { ...v, tagIds: updatedTagIds }
                        : v
                ));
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
                const updatedTagIds = [...(selectedVideo.tagIds || []), tagId];
                setSelectedVideo({ ...selectedVideo, tagIds: updatedTagIds });
                setVideos(prev => prev.map(v =>
                    v.contentId === selectedVideo.contentId
                        ? { ...v, tagIds: updatedTagIds }
                        : v
                ));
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
            {/* Header */}
            <Card className="w-full rounded-lg border-2 border-black p-4">
                <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-foreground" />
                    <h3 className="text-lg font-semibold text-foreground">AI Slop Videos</h3>
                </div>
                <p className="text-muted-foreground text-sm mt-2">
                    {videos.length} video{videos.length !== 1 ? "s" : ""} detected as AI content
                </p>
            </Card>

            {/* Video Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {videos.map((video) => (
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
                            <div className="absolute top-2 right-2">
                                <span className="px-2 py-1 bg-purple-100 border border-purple-600 text-purple-800 rounded text-xs font-semibold flex items-center gap-1">
                                    <Bot className="w-3 h-3" />
                                    AI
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
                            <div className="flex flex-wrap gap-1 mt-2">
                                {video.tagIds?.map((tagId) => (
                                    <EditableTagPill key={tagId} tagId={tagId} />
                                ))}
                            </div>
                        </div>
                    </Card>
                ))}
            </div>

            {videos.length === 0 && (
                <div className="text-center py-12">
                    <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No AI slop videos found</p>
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
                        <div className="flex flex-col gap-2">
                            <Button
                                onClick={handleUnmarkAsAI}
                                disabled={resolving || deleting}
                                className="w-full bg-green-600 hover:bg-green-700 border-green-800 text-white justify-center gap-2"
                            >
                                {resolving ? (
                                    <><Loader size="sm" variant="outline" className="mr-2 [&>div]:border-white" />Unmarking...</>
                                ) : (
                                    <><Check className="w-4 h-4" />Unmark as AI</>
                                )}
                            </Button>
                            <Button
                                onClick={() => setShowDeleteModal(true)}
                                disabled={resolving || deleting}
                                className="w-full bg-red-600 hover:bg-red-700 border-red-800 text-white justify-center gap-2"
                            >
                                <X className="w-4 h-4" />
                                Delete Video
                            </Button>
                        </div>
                    }
                />
            )}

            {/* Delete Modal with Reason */}
            {showDeleteModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-60">
                    <Card className="max-w-md w-full">
                        <Card.Header>
                            <Card.Title>Delete AI Slop Video</Card.Title>
                        </Card.Header>
                        <Card.Content className="space-y-4">
                            <Text as="p" className="text-sm text-muted-foreground">
                                Please provide a reason for deleting this video. This action cannot be undone.
                            </Text>
                            <textarea
                                value={deleteReason}
                                onChange={(e) => setDeleteReason(e.target.value)}
                                placeholder="Enter reason for deletion..."
                                rows={3}
                                className="w-full px-3 py-2 bg-background border-2 border-black rounded text-foreground placeholder-muted-foreground focus:outline-none resize-none"
                                autoFocus
                            />
                            <div className="flex gap-2 pt-2">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setShowDeleteModal(false);
                                        setDeleteReason("");
                                    }}
                                    disabled={deleting}
                                    className="flex-1"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={handleDelete}
                                    disabled={deleting || !deleteReason.trim()}
                                    className="flex-1 bg-red-600 hover:bg-red-700 border-red-800 text-white"
                                >
                                    {deleting ? (
                                        <><Loader size="sm" variant="outline" className="mr-2 [&>div]:border-white" />Deleting...</>
                                    ) : (
                                        "Delete"
                                    )}
                                </Button>
                            </div>
                        </Card.Content>
                    </Card>
                </div>
            )}
        </div>
    );
}
