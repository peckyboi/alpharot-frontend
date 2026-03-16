import { useState, useEffect, useCallback } from "react";
import { Bot, Play } from "lucide-react";
import EditableTagPill from "./tags/EditableTagPill";
import { toast } from "sonner";
import { Button } from "@/components/retroui/Button";
import { Card } from "@/components/retroui/Card";
import { Loader } from "@/components/retroui/Loader";
import ConfirmModal from "./ConfirmModal";
import VideoDetailModal from "./moderation/VideoDetailModal";
import DraggableTagManagement from "./tags/DraggableTagManagement";
import { deleteContent, addTagToContent, removeTagFromContent, getAIContents } from "../services/contentService";
import { getApprovedTags } from "../services/tagService";

export default function AISlopTab() {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [deletingVideo, setDeletingVideo] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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
                console.log(response.data)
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

    const handleDeleteVideo = async () => {
        if (!selectedVideo) return;

        setDeletingVideo(true);
        try {
            const response = await deleteContent(selectedVideo.contentId);

            if (response.status === 200) {
                toast.success("AI slop video deleted successfully");
                setSelectedVideo(null);
                setShowDeleteConfirm(false);
                fetchVideos();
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
                        <Button
                            onClick={() => setShowDeleteConfirm(true)}
                            disabled={deletingVideo}
                            className="w-full bg-red-600 hover:bg-red-700 border-red-800 text-white justify-center"
                        >
                            {deletingVideo ? (
                                <><Loader size="sm" variant="outline" className="mr-2 [&>div]:border-white" />Deleting...</>
                            ) : (
                                "Delete AI Slop Video"
                            )}
                        </Button>
                    }
                />
            )}

            {/* Delete Confirm Modal */}
            <ConfirmModal
                isOpen={showDeleteConfirm}
                title="Delete AI Slop Video"
                message="Are you sure you want to delete this AI-detected video? This action cannot be undone."
                onConfirm={handleDeleteVideo}
                onCancel={() => setShowDeleteConfirm(false)}
                confirmText="Delete"
                variant="danger"
            />
        </div>
    );
}
