import { useState, useEffect, useCallback, useRef } from "react";
import { getAuth } from "firebase/auth";
import { Play, Check, X, Eye, Clock, Loader2, Tag, User } from "lucide-react";
import Draggable from "react-draggable";
import FlaggedContentTab from "../components/FlaggedContentTab";
import AllVideosTab from "../components/AllVideosTab";
import EditableTagPill from "../components/tags/EditableTagPill";
import UploaderInfo from "../components/moderation/UploaderInfo";
import { formatDate } from "../utils/formatters";
import { showToast } from "../components/Toast";

const API_URL = import.meta.env.VITE_API_URL;

// DraggableTag component - unique to VideoReviewPage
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
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border cursor-grab active:cursor-grabbing select-none bg-cyan-900/30 border-cyan-700 text-cyan-300 hover:bg-cyan-900/50 ${dragging ? "!z-[9999] shadow-lg relative" : ""}`}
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
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/tags/approved`, {
                method: "GET",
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

    useEffect(() => {
        if (activeTab === "pending") {
            fetchPendingVideos();
        }
    }, [activeTab]);

    const fetchPendingVideos = async () => {
        setLoading(true);
        setError(null);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/pending`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const data = await response.json();
                setVideos(data);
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
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${video.contentId}/approve`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                showToast("Video approved successfully", "success");
                fetchPendingVideos();
                setSelectedVideo(null);
            } else {
                throw new Error("Failed to approve video");
            }
        } catch (err) {
            showToast(err.message || "Failed to approve video", "error");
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
            showToast("Please provide a rejection reason", "error");
            return;
        }

        setActionLoading(videoToReject.contentId);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${videoToReject.contentId}/deny`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ reason: rejectReason.trim() }),
            });

            if (response.ok) {
                showToast("Video rejected", "success");
                fetchPendingVideos();
                setSelectedVideo(null);
                setShowRejectModal(false);
                setRejectReason("");
                setVideoToReject(null);
            } else {
                throw new Error("Failed to reject video");
            }
        } catch (err) {
            showToast(err.message || "Failed to reject video", "error");
        } finally {
            setActionLoading(null);
        }
    };

    const handleRemoveTag = async (videoId, tagId) => {
        setRemovingTag(tagId);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${videoId}/tags/${tagId}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                showToast("Tag removed successfully", "success");
                fetchPendingVideos();

                if (selectedVideo?.contentId === videoId) {
                    const updatedTagIds = selectedVideo.tagIds?.filter(id => id !== tagId) || [];
                    setSelectedVideo({ ...selectedVideo, tagIds: updatedTagIds });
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

    const handleAddTagToVideo = async (videoId, tagId) => {
        setAddingTag(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${videoId}/tags`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ tagId }),
            });

            if (response.ok) {
                showToast("Tag added successfully", "success");
                fetchPendingVideos();

                if (selectedVideo?.contentId === videoId) {
                    const updatedTagIds = [...(selectedVideo.tagIds || []), tagId];
                    setSelectedVideo({ ...selectedVideo, tagIds: updatedTagIds });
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

    const handleDragStop = (e, tag) => {
        setIsDragging(false);

        // Get modal drop zone element (the tag assignment area in the modal)
        const modalDropZone = document.getElementById('modal-tag-drop-zone');
        if (!modalDropZone) return;

        const rect = modalDropZone.getBoundingClientRect();
        const mouseX = e.clientX;
        const mouseY = e.clientY;

        // Check if dropped over the drop zone
        if (
            mouseX >= rect.left &&
            mouseX <= rect.right &&
            mouseY >= rect.top &&
            mouseY <= rect.bottom
        ) {
            // Check if tag is already assigned
            if (!selectedVideo.tagIds?.includes(tag.tagId)) {
                handleAddTagToVideo(selectedVideo.contentId, tag.tagId);
            } else {
                showToast("Tag already assigned to this video", "info");
            }
        }
    };

    // Render tabs
    if (activeTab === "flagged") {
        return (
            <main className="flex-1 overflow-y-auto p-8">
                <div className="max-w-7xl mx-auto">
                    <div className="flex items-center justify-between mb-6">
                        <h1 className="text-3xl font-bold text-white">Video Review</h1>
                    </div>

                    {/* Tabs */}
                    <div className="flex gap-2 mb-6 border-b border-dark-border">
                        <button
                            onClick={() => setActiveTab("pending")}
                            className="px-4 py-2 text-text-secondary hover:text-white transition"
                        >
                            Pending Review
                        </button>
                        <button
                            onClick={() => setActiveTab("flagged")}
                            className="px-4 py-2 text-white border-b-2 border-cyan-accent"
                        >
                            Flagged Content
                        </button>
                        <button
                            onClick={() => setActiveTab("all")}
                            className="px-4 py-2 text-text-secondary hover:text-white transition"
                        >
                            All Videos
                        </button>
                    </div>

                    <FlaggedContentTab />
                </div>
            </main>
        );
    }

    if (activeTab === "all") {
        return (
            <main className="flex-1 overflow-y-auto p-8">
                <div className="max-w-7xl mx-auto">
                    <div className="flex items-center justify-between mb-6">
                        <h1 className="text-3xl font-bold text-white">Video Review</h1>
                    </div>

                    {/* Tabs */}
                    <div className="flex gap-2 mb-6 border-b border-dark-border">
                        <button
                            onClick={() => setActiveTab("pending")}
                            className="px-4 py-2 text-text-secondary hover:text-white transition"
                        >
                            Pending Review
                        </button>
                        <button
                            onClick={() => setActiveTab("flagged")}
                            className="px-4 py-2 text-text-secondary hover:text-white transition"
                        >
                            Flagged Content
                        </button>
                        <button
                            onClick={() => setActiveTab("all")}
                            className="px-4 py-2 text-white border-b-2 border-cyan-accent"
                        >
                            All Videos
                        </button>
                    </div>

                    <AllVideosTab />
                </div>
            </main>
        );
    }

    // Pending tab (default)
    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-3xl font-bold text-white">Video Review</h1>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 mb-6 border-b border-dark-border">
                    <button
                        onClick={() => setActiveTab("pending")}
                        className="px-4 py-2 text-white border-b-2 border-cyan-accent"
                    >
                        Pending Review
                    </button>
                    <button
                        onClick={() => setActiveTab("flagged")}
                        className="px-4 py-2 text-text-secondary hover:text-white transition"
                    >
                        Flagged Content
                    </button>
                    <button
                        onClick={() => setActiveTab("all")}
                        className="px-4 py-2 text-text-secondary hover:text-white transition"
                    >
                        All Videos
                    </button>
                </div>

                {loading && (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="w-8 h-8 animate-spin text-cyan-accent" />
                    </div>
                )}

                {error && (
                    <div className="text-center py-12">
                        <p className="text-red-400">{error}</p>
                    </div>
                )}

                {!loading && !error && videos.length === 0 && (
                    <div className="text-center py-12">
                        <Check className="w-12 h-12 text-green-400 mx-auto mb-4" />
                        <p className="text-text-secondary">No pending videos to review</p>
                    </div>
                )}

                {/* Video Queue */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {videos.map((video) => (
                        <div
                            key={video.contentId}
                            onClick={() => setSelectedVideo(video)}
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
                                <div className="absolute top-2 right-2">
                                    <span className="px-2 py-1 bg-yellow-900/30 border-yellow-600 text-yellow-300 rounded text-xs font-semibold border">
                                        Pending
                                    </span>
                                </div>
                            </div>
                            <div className="p-3">
                                <h4 className="text-sm font-semibold text-white truncate mb-1">
                                    {video.contentName || "Untitled"}
                                </h4>
                                <div className="flex items-center gap-1 text-xs text-text-secondary mb-2">
                                    <User className="w-3 h-3" />
                                    <UploaderInfo userId={video.userId} showAvatar={false} />
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {video.tagIds?.slice(0, 3).map(tagId => (
                                        <EditableTagPill key={tagId} tagId={tagId} />
                                    ))}
                                    {video.tagIds && video.tagIds.length > 3 && (
                                        <span className="text-xs text-text-muted">
                                            +{video.tagIds.length - 3}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Video Detail Modal */}
                {selectedVideo && (
                    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50" onClick={() => setSelectedVideo(null)}>
                        <div className="bg-dark-card rounded-xl border border-dark-border max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                            <div className="p-6">
                                {/* Header */}
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h2 className="text-2xl font-bold text-white mb-2">
                                            {selectedVideo.contentName || "Untitled"}
                                        </h2>
                                        <UploaderInfo userId={selectedVideo.userId} />
                                    </div>
                                    <button
                                        onClick={() => setSelectedVideo(null)}
                                        className="text-text-muted hover:text-white transition"
                                    >
                                        <X className="w-6 h-6" />
                                    </button>
                                </div>

                                {/* Video Player - 16:9 aspect ratio */}
                                <div className="aspect-video bg-dark-bg rounded-lg mb-4">
                                    {selectedVideo.url ? (
                                        <video
                                            src={selectedVideo.url}
                                            controls
                                            className="w-full h-full rounded-lg"
                                            autoPlay
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Play className="w-16 h-16 text-text-muted" />
                                        </div>
                                    )}
                                </div>

                                {/* Description */}
                                <div className="mb-4">
                                    <h3 className="text-sm font-semibold text-white mb-2">Description</h3>
                                    <p className="text-text-secondary text-sm">
                                        {selectedVideo.contentDesc || "No description provided"}
                                    </p>
                                </div>

                                {/* Tags Section with Drag-and-Drop INSIDE Modal */}
                                <div className="mb-6">
                                    <h3 className="text-sm font-semibold text-white mb-3">Tags</h3>

                                    {/* Assigned Tags - Drop Zone */}
                                    <div
                                        id="modal-tag-drop-zone"
                                        className={`min-h-[60px] p-3 border-2 border-dashed rounded-lg mb-4 ${
                                            isDragging ? 'border-cyan-accent bg-cyan-900/20' : 'border-dark-border bg-dark-sidebar'
                                        }`}
                                    >
                                        <p className="text-xs text-text-secondary mb-2">
                                            {isDragging ? 'Drop tag here to assign' : 'Assigned tags:'}
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                            {selectedVideo.tagIds && selectedVideo.tagIds.length > 0 ? (
                                                selectedVideo.tagIds.map(tagId => (
                                                    <EditableTagPill
                                                        key={tagId}
                                                        tagId={tagId}
                                                        onRemove={() => handleRemoveTag(selectedVideo.contentId, tagId)}
                                                        removing={removingTag === tagId}
                                                    />
                                                ))
                                            ) : (
                                                <p className="text-text-muted text-sm">No tags assigned yet</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Available Tags - Draggable Pool INSIDE MODAL */}
                                    <div className="bg-dark-bg border border-dark-border rounded-lg p-3">
                                        <div className="flex items-center justify-between mb-2">
                                            <h4 className="text-xs font-semibold text-white">Available Tags (Drag to Assign)</h4>
                                            <input
                                                type="text"
                                                value={tagSearchQuery}
                                                onChange={(e) => setTagSearchQuery(e.target.value)}
                                                placeholder="Search..."
                                                className="px-2 py-1 bg-dark-sidebar border border-dark-border rounded text-white text-xs placeholder-text-secondary focus:outline-none focus:border-cyan-accent transition w-32"
                                            />
                                        </div>
                                        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                                            {allTags
                                                .filter(tag =>
                                                    tag.tagName.toLowerCase().includes(tagSearchQuery.toLowerCase()) &&
                                                    !selectedVideo.tagIds?.includes(tag.tagId)
                                                )
                                                .map(tag => (
                                                    <DraggableTag
                                                        key={tag.tagId}
                                                        tag={tag}
                                                        onDragStart={() => setIsDragging(true)}
                                                        onDragEnd={() => setIsDragging(false)}
                                                        onDrag={() => {}}
                                                        onStop={(e) => handleDragStop(e, tag)}
                                                    />
                                                ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleApprove(selectedVideo)}
                                        disabled={actionLoading === selectedVideo.contentId}
                                        className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-semibold transition disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        {actionLoading === selectedVideo.contentId ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Approving...
                                            </>
                                        ) : (
                                            <>
                                                <Check className="w-4 h-4" />
                                                Approve
                                            </>
                                        )}
                                    </button>
                                    <button
                                        onClick={() => handleRejectClick(selectedVideo)}
                                        disabled={actionLoading === selectedVideo.contentId}
                                        className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-semibold transition disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        <X className="w-4 h-4" />
                                        Reject
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Reject Modal */}
                {showRejectModal && (
                    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[60]">
                        <div className="bg-dark-card rounded-xl border border-dark-border max-w-md w-full p-6">
                            <h3 className="text-xl font-bold text-white mb-4">Reject Video</h3>
                            <p className="text-text-secondary text-sm mb-4">
                                Please provide a reason for rejecting this video:
                            </p>
                            <textarea
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder="Enter rejection reason..."
                                rows={4}
                                className="w-full px-3 py-2 bg-dark-sidebar border border-dark-border rounded text-white placeholder-text-secondary mb-4 focus:outline-none focus:border-cyan-accent transition resize-none"
                            />
                            <div className="flex gap-2">
                                <button
                                    onClick={handleRejectConfirm}
                                    disabled={!rejectReason.trim() || actionLoading}
                                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-semibold transition disabled:opacity-50"
                                >
                                    {actionLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                                            Rejecting...
                                        </>
                                    ) : (
                                        "Confirm Reject"
                                    )}
                                </button>
                                <button
                                    onClick={() => {
                                        setShowRejectModal(false);
                                        setRejectReason("");
                                        setVideoToReject(null);
                                    }}
                                    className="flex-1 px-4 py-2 bg-dark-sidebar hover:bg-dark-hover text-white rounded font-semibold transition"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}
