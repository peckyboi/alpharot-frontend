import { useState, useEffect, useCallback, useRef } from "react";
import { Play, Check, X, Tag, User } from "lucide-react";
import Draggable from "react-draggable";
import { toast } from "sonner";
import FlaggedContentTab from "../components/FlaggedContentTab";
import AllVideosTab from "../components/AllVideosTab";
import AISlopTab from "../components/AISlopTab";
import EditableTagPill from "../components/tags/EditableTagPill";
import UploaderInfo from "../components/moderation/UploaderInfo";
import {
    getPendingContents,
    approveContent,
    rejectContent,
    addTagToContent,
    removeTagFromContent,
} from "../services/contentService";
import { getApprovedTags } from "../services/tagService";
import { Text } from "@/components/retroui/Text";
import { Button } from "@/components/retroui/Button";
import { Card } from "@/components/retroui/Card";
import { Loader } from "@/components/retroui/Loader";

const TABS = [
    { key: "pending", label: "Pending Review" },
    { key: "flagged", label: "Flagged Content" },
    { key: "ai_slop", label: "AI Slop Videos" },
    { key: "all", label: "All Videos" },
];

function DraggableTag({ tag, onDrag, onStop, onDragStart, onDragEnd }) {
    const nodeRef = useRef(null);
    const [dragging, setDragging] = useState(false);

    return (
        <Draggable
            nodeRef={nodeRef}
            position={{ x: 0, y: 0 }}
            onStart={() => {
                setDragging(true);
                onDragStart?.();
            }}
            onDrag={onDrag}
            onStop={(e) => {
                setDragging(false);
                onDragEnd?.();
                onStop(e, tag);
            }}
        >
            <span
                ref={nodeRef}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border-2 border-black cursor-grab active:cursor-grabbing select-none bg-background text-foreground hover:bg-muted ${dragging ? "z-9999! shadow-lg relative" : ""}`}
            >
                <Tag className="w-3 h-3" />
                {tag.tagName}
            </span>
        </Draggable>
    );
}

export default function VideoReviewPage() {
    const [activeTab, setActiveTab] = useState("pending");
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [error, setError] = useState(null);
    const [actionLoading, setActionLoading] = useState(null);
    const [rejectReason, setRejectReason] = useState("");
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [videoToReject, setVideoToReject] = useState(null);
    const [removingTag, setRemovingTag] = useState(null);
    const [addingTag, setAddingTag] = useState(false);
    const [allTags, setAllTags] = useState([]);
    const [isDragging, setIsDragging] = useState(false);
    const [tagSearchQuery, setTagSearchQuery] = useState("");

    const fetchAllTags = useCallback(async () => {
        try {
            const response = await getApprovedTags();
            if (response.status === 200) setAllTags(response.data || []);
        } catch (error) {
            console.error("Error fetching tags:", error);
        }
    }, []);

    useEffect(() => {
        fetchAllTags();
    }, [fetchAllTags]);

    useEffect(() => {
        if (activeTab === "pending") fetchPendingVideos();
    }, [activeTab]);

    const fetchPendingVideos = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await getPendingContents();
            if (response.status === 200) {
                setVideos(response.data);
            } else {
                throw new Error("Failed to fetch videos");
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (video) => {
        setActionLoading(video.contentId);
        try {
            const response = await approveContent(video.contentId);
            if (response.status === 200) {
                toast.success("Video approved successfully");
                fetchPendingVideos();
                setSelectedVideo(null);
            } else {
                throw new Error("Failed to approve video");
            }
        } catch (err) {
            toast.error(err.message || "Failed to approve video");
        } finally {
            setActionLoading(null);
        }
    };

    const handleRejectClick = (video) => {
        setVideoToReject(video);
        setShowRejectModal(true);
    };

    const handleRejectConfirm = async () => {
        if (!videoToReject || !rejectReason.trim()) {
            toast.error("Please provide a rejection reason");
            return;
        }
        setActionLoading(videoToReject.contentId);
        try {
            const response = await rejectContent(
                videoToReject.contentId,
                rejectReason.trim(),
            );
            if (response.status === 200) {
                toast.success("Video rejected");
                fetchPendingVideos();
                setSelectedVideo(null);
                setShowRejectModal(false);
                setRejectReason("");
                setVideoToReject(null);
            } else {
                throw new Error("Failed to reject video");
            }
        } catch (err) {
            toast.error(err.message || "Failed to reject video");
        } finally {
            setActionLoading(null);
        }
    };

    const handleRemoveTag = async (videoId, tagId) => {
        setRemovingTag(tagId);
        try {
            const response = await removeTagFromContent(videoId, tagId);
            if (response.status === 200) {
                toast.success("Tag removed successfully");
                fetchPendingVideos();
                if (selectedVideo?.contentId === videoId) {
                    setSelectedVideo({
                        ...selectedVideo,
                        tagIds:
                            selectedVideo.tagIds?.filter(
                                (id) => id !== tagId,
                            ) || [],
                    });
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

    const handleAddTagToVideo = async (videoId, tagId) => {
        setAddingTag(true);
        try {
            const response = await addTagToContent(videoId, tagId);
            if (response.status === 200) {
                toast.success("Tag added successfully");
                fetchPendingVideos();
                if (selectedVideo?.contentId === videoId) {
                    setSelectedVideo({
                        ...selectedVideo,
                        tagIds: [...(selectedVideo.tagIds || []), tagId],
                    });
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

    const handleDragStop = (e, tag) => {
        setIsDragging(false);
        const modalDropZone = document.getElementById("modal-tag-drop-zone");
        if (!modalDropZone) return;
        const rect = modalDropZone.getBoundingClientRect();
        if (
            e.clientX >= rect.left &&
            e.clientX <= rect.right &&
            e.clientY >= rect.top &&
            e.clientY <= rect.bottom
        ) {
            if (!selectedVideo.tagIds?.includes(tag.tagId)) {
                handleAddTagToVideo(selectedVideo.contentId, tag.tagId);
            } else {
                toast.info("Tag already assigned to this video");
            }
        }
    };

    const TabBar = () => (
        <div className="flex gap-8 mb-6 border-b-2 border-black">
            {TABS.map(({ key, label }) => (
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

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-7xl mx-auto">
                <Text as="h2" className="mb-6">
                    Video Review
                </Text>

                <TabBar />

                {/* Flagged tab */}
                {activeTab === "flagged" && <FlaggedContentTab />}

                {/* AI Slop tab */}
                {activeTab === "ai_slop" && <AISlopTab />}

                {/* All Videos tab */}
                {activeTab === "all" && <AllVideosTab />}

                {/* Pending tab */}
                {activeTab === "pending" && (
                    <>
                        {loading && (
                            <div className="flex items-center justify-center h-64">
                                <Loader size="lg" />
                            </div>
                        )}

                        {error && (
                            <div className="text-center py-12">
                                <Text as="p" className="text-red-600">
                                    {error}
                                </Text>
                            </div>
                        )}

                        {!loading && !error && videos.length === 0 && (
                            <div className="text-center py-12 space-y-2">
                                <Check className="w-12 h-12 text-green-600 mx-auto" />
                                <Text as="p" className="text-muted-foreground">
                                    No pending videos to review
                                </Text>
                            </div>
                        )}

                        {/* Video Queue */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {videos.map((video) => (
                                <button
                                    key={video.contentId}
                                    onClick={() => setSelectedVideo(video)}
                                    className="bg-background rounded border-2 border-black overflow-hidden cursor-pointer hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none shadow-shadow transition-all text-left w-full"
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
                                            <span className="px-2 py-0.5 bg-yellow-100 border-2 border-yellow-600 text-yellow-800 rounded text-xs font-semibold">
                                                Pending
                                            </span>
                                        </div>
                                    </div>
                                    <div className="p-3">
                                        <Text
                                            as="p"
                                            className="text-sm font-semibold truncate mb-1"
                                        >
                                            {video.contentName || "Untitled"}
                                        </Text>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                                            <User className="w-3 h-3" />
                                            <UploaderInfo
                                                userId={video.userId}
                                                showAvatar={false}
                                            />
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                            {video.tagIds
                                                ?.slice(0, 3)
                                                .map((tagId) => (
                                                    <EditableTagPill
                                                        key={tagId}
                                                        tagId={tagId}
                                                    />
                                                ))}
                                            {video.tagIds &&
                                                video.tagIds.length > 3 && (
                                                    <span className="text-xs text-muted-foreground">
                                                        +
                                                        {video.tagIds.length -
                                                            3}
                                                    </span>
                                                )}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Video Detail Modal */}
                        {selectedVideo && (
                            <div
                                className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
                                onClick={() => setSelectedVideo(null)}
                            >
                                <Card
                                    className="max-w-4xl w-full max-h-[90vh] overflow-y-auto"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <Card.Header>
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <Card.Title>
                                                    {selectedVideo.contentName ||
                                                        "Untitled"}
                                                </Card.Title>
                                                <UploaderInfo
                                                    userId={
                                                        selectedVideo.userId
                                                    }
                                                />
                                            </div>
                                            <button
                                                onClick={() =>
                                                    setSelectedVideo(null)
                                                }
                                                className="text-muted-foreground hover:text-foreground transition"
                                            >
                                                <X className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </Card.Header>
                                    <Card.Content className="space-y-4">
                                        {/* Video Player */}
                                        <div className="aspect-video bg-muted rounded border-2 border-black">
                                            {selectedVideo.url ? (
                                                <video
                                                    src={selectedVideo.url}
                                                    controls
                                                    autoPlay
                                                    className="w-full h-full rounded"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <Play className="w-16 h-16 text-muted-foreground" />
                                                </div>
                                            )}
                                        </div>

                                        {/* Description */}
                                        <div>
                                            <Text
                                                as="p"
                                                className="text-xs text-muted-foreground font-medium mb-1"
                                            >
                                                Description
                                            </Text>
                                            <Text as="p" className="text-sm">
                                                {selectedVideo.contentDesc ||
                                                    "No description provided"}
                                            </Text>
                                        </div>

                                        {/* Tags */}
                                        <div>
                                            <Text
                                                as="p"
                                                className="text-xs text-muted-foreground font-medium mb-2"
                                            >
                                                Tags
                                            </Text>

                                            {/* Drop Zone */}
                                            <div
                                                id="modal-tag-drop-zone"
                                                className={`min-h-15 p-3 border-2 border-dashed rounded mb-3 transition-colors ${
                                                    isDragging
                                                        ? "border-black bg-muted"
                                                        : "border-black bg-background"
                                                }`}
                                            >
                                                <Text
                                                    as="p"
                                                    className="text-xs text-muted-foreground mb-2"
                                                >
                                                    {isDragging
                                                        ? "Drop tag here to assign"
                                                        : "Assigned tags:"}
                                                </Text>
                                                <div className="flex flex-wrap gap-2">
                                                    {selectedVideo.tagIds &&
                                                    selectedVideo.tagIds
                                                        .length > 0 ? (
                                                        selectedVideo.tagIds.map(
                                                            (tagId) => (
                                                                <EditableTagPill
                                                                    key={tagId}
                                                                    tagId={
                                                                        tagId
                                                                    }
                                                                    onRemove={() =>
                                                                        handleRemoveTag(
                                                                            selectedVideo.contentId,
                                                                            tagId,
                                                                        )
                                                                    }
                                                                    removing={
                                                                        removingTag ===
                                                                        tagId
                                                                    }
                                                                />
                                                            ),
                                                        )
                                                    ) : (
                                                        <Text
                                                            as="p"
                                                            className="text-sm text-muted-foreground"
                                                        >
                                                            No tags assigned yet
                                                        </Text>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Available Tags Pool */}
                                            <div className="bg-background border-2 border-black rounded p-3">
                                                <div className="flex items-center justify-between mb-2">
                                                    <Text
                                                        as="p"
                                                        className="text-xs font-semibold"
                                                    >
                                                        Available Tags (Drag to
                                                        Assign)
                                                    </Text>
                                                    <input
                                                        type="text"
                                                        value={tagSearchQuery}
                                                        onChange={(e) =>
                                                            setTagSearchQuery(
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Search..."
                                                        className="px-2 py-1 bg-muted border-2 border-black rounded text-foreground text-xs placeholder:text-muted-foreground focus:outline-none transition w-32"
                                                    />
                                                </div>
                                                <div
                                                    className={`flex flex-wrap gap-2 ${isDragging ? "" : "max-h-32 overflow-y-auto"}`}
                                                >
                                                    {allTags
                                                        .filter(
                                                            (tag) =>
                                                                tag.tagName
                                                                    .toLowerCase()
                                                                    .includes(
                                                                        tagSearchQuery.toLowerCase(),
                                                                    ) &&
                                                                !selectedVideo.tagIds?.includes(
                                                                    tag.tagId,
                                                                ),
                                                        )
                                                        .map((tag) => (
                                                            <DraggableTag
                                                                key={tag.tagId}
                                                                tag={tag}
                                                                onDragStart={() =>
                                                                    setIsDragging(
                                                                        true,
                                                                    )
                                                                }
                                                                onDragEnd={() =>
                                                                    setIsDragging(
                                                                        false,
                                                                    )
                                                                }
                                                                onDrag={() => {}}
                                                                onStop={(e) =>
                                                                    handleDragStop(
                                                                        e,
                                                                        tag,
                                                                    )
                                                                }
                                                            />
                                                        ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex gap-2">
                                            <Button
                                                onClick={() =>
                                                    handleApprove(selectedVideo)
                                                }
                                                disabled={
                                                    actionLoading ===
                                                    selectedVideo.contentId
                                                }
                                                className="flex-1 justify-center bg-green-600 hover:bg-green-700 border-green-800 text-white"
                                            >
                                                {actionLoading ===
                                                selectedVideo.contentId ? (
                                                    <Loader
                                                        size="sm"
                                                        variant="secondary"
                                                    />
                                                ) : (
                                                    <>
                                                        <Check className="w-4 h-4 mr-1" />
                                                        Approve
                                                    </>
                                                )}
                                            </Button>
                                            <Button
                                                onClick={() =>
                                                    handleRejectClick(
                                                        selectedVideo,
                                                    )
                                                }
                                                disabled={
                                                    actionLoading ===
                                                    selectedVideo.contentId
                                                }
                                                className="flex-1 justify-center bg-red-600 hover:bg-red-700 border-red-800 text-white"
                                            >
                                                <X className="w-4 h-4 mr-1" />
                                                Reject
                                            </Button>
                                        </div>
                                    </Card.Content>
                                </Card>
                            </div>
                        )}

                        {/* Reject Modal */}
                        {showRejectModal && (
                            <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[60]">
                                <Card className="max-w-md w-full">
                                    <Card.Header>
                                        <Card.Title>Reject Video</Card.Title>
                                    </Card.Header>
                                    <Card.Content className="space-y-4">
                                        <Text
                                            as="p"
                                            className="text-sm text-muted-foreground"
                                        >
                                            Please provide a reason for
                                            rejecting this video:
                                        </Text>
                                        <textarea
                                            value={rejectReason}
                                            onChange={(e) =>
                                                setRejectReason(e.target.value)
                                            }
                                            placeholder="Enter rejection reason..."
                                            rows={4}
                                            className="w-full px-3 py-2 bg-background border-2 border-black rounded text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition resize-none text-sm"
                                        />
                                        <div className="flex gap-2">
                                            <Button
                                                onClick={handleRejectConfirm}
                                                disabled={
                                                    !rejectReason.trim() ||
                                                    actionLoading
                                                }
                                                className="flex-1 justify-center bg-red-600 hover:bg-red-700 border-red-800 text-white"
                                            >
                                                {actionLoading ? (
                                                    <Loader
                                                        size="sm"
                                                        variant="secondary"
                                                    />
                                                ) : (
                                                    "Confirm Reject"
                                                )}
                                            </Button>
                                            <Button
                                                variant="outline"
                                                onClick={() => {
                                                    setShowRejectModal(false);
                                                    setRejectReason("");
                                                    setVideoToReject(null);
                                                }}
                                                className="flex-1 justify-center"
                                            >
                                                Cancel
                                            </Button>
                                        </div>
                                    </Card.Content>
                                </Card>
                            </div>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}
