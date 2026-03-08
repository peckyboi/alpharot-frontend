import { useState, useEffect, useCallback, useRef } from "react";
import { getAuth } from "firebase/auth";
import { Play, Check, X, Eye, Clock, Loader2, Tag, User } from "lucide-react";
import Draggable from "react-draggable";
import FlaggedContentTab from "../components/FlaggedContentTab";
import AllVideosTab from "../components/AllVideosTab";

const API_URL = import.meta.env.VITE_API_URL;

// Tag cache and in-flight request deduplication
const tagCache = new Map();
const tagPendingRequests = new Map();

// User cache and in-flight request deduplication
const userCache = new Map();
const userPendingRequests = new Map();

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

async function fetchUserById(userId) {
    if (userCache.has(userId)) {
        return userCache.get(userId);
    }

    if (userPendingRequests.has(userId)) {
        return userPendingRequests.get(userId);
    }

    const request = (async () => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/users/${userId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                const data = await response.json();
                userCache.set(userId, data);
                return data;
            }
            return null;
        } catch (error) {
            console.error("Error fetching user:", error);
            return null;
        } finally {
            userPendingRequests.delete(userId);
        }
    })();

    userPendingRequests.set(userId, request);
    return request;
}

function UploaderInfo({ userId, showAvatar = true }) {
    const [user, setUser] = useState(userCache.get(userId) || null);
    const [loading, setLoading] = useState(!userCache.has(userId));

    useEffect(() => {
        if (userCache.has(userId)) {
            setUser(userCache.get(userId));
            setLoading(false);
            return;
        }

        let cancelled = false;

        fetchUserById(userId).then((data) => {
            if (!cancelled && data) {
                setUser(data);
            }
            if (!cancelled) {
                setLoading(false);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [userId]);

    if (loading) {
        return (
            <div className="flex items-center gap-2">
                {showAvatar && (
                    <div className="w-6 h-6 rounded-full bg-dark-border animate-pulse" />
                )}
                <span className="text-text-muted text-sm">Loading...</span>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex items-center gap-2">
                {showAvatar && (
                    <div className="w-6 h-6 rounded-full bg-dark-border flex items-center justify-center">
                        <User className="w-4 h-4 text-text-muted" />
                    </div>
                )}
                <span className="text-text-secondary text-sm">Unknown</span>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2">
            {showAvatar &&
                (user.profilePictureUrl ? (
                    <img
                        src={user.profilePictureUrl}
                        alt={user.name}
                        className="w-6 h-6 rounded-full object-cover"
                    />
                ) : (
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold">
                        {user.name?.charAt(0).toUpperCase() || "U"}
                    </div>
                ))}
            <span className="text-text-secondary text-sm">
                {user.name || user.username}
            </span>
        </div>
    );
}

function TagPill({ tagId, onRemove, removing }) {
    const [tag, setTag] = useState(tagCache.get(tagId) || null);
    const [loading, setLoading] = useState(!tagCache.has(tagId));

    useEffect(() => {
        if (tagCache.has(tagId)) {
            setTag(tagCache.get(tagId));
            setLoading(false);
            return;
        }

        let cancelled = false;

        fetchTagById(tagId).then((data) => {
            if (!cancelled && data) {
                setTag(data);
            }
            if (!cancelled) {
                setLoading(false);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [tagId]);

    if (loading) {
        return (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-dark-bg border border-dark-border text-text-muted">
                <Loader2 className="w-3 h-3 animate-spin" />
            </span>
        );
    }

    if (!tag) {
        return null;
    }

    return (
        <span
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${tag.isApproved ? "bg-cyan-900/30 border-cyan-700 text-cyan-300" : "bg-yellow-900/30 border-yellow-600 text-yellow-300"}`}
        >
            <Tag className="w-3 h-3" />
            {tag.tagName}
            {!tag.isApproved && (
                <span className="text-yellow-400 text-[10px]">(pending)</span>
            )}
            {onRemove && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove(tagId);
                    }}
                    disabled={removing}
                    className={`ml-1 p-0.5 rounded-full ${tag.isApproved ? "hover:bg-cyan-800 text-cyan-300 hover:text-cyan-200" : "hover:bg-yellow-800 text-yellow-300 hover:text-yellow-200"} transition disabled:opacity-50`}
                    title="Remove tag"
                >
                    {removing ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                        <X className="w-3 h-3" />
                    )}
                </button>
            )}
        </span>
    );
}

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
    const [dragOverTags, setDragOverTags] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [tagSearchQuery, setTagSearchQuery] = useState("");

    const fetchAllTags = useCallback(async () => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/tags/approved`, {
                headers: {
                    method: "GET",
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

    const fetchVideos = useCallback(async () => {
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

            if (!response.ok) {
                throw new Error("Failed to fetch videos");
            }

            const data = await response.json();
            setVideos(data || []);
        } catch (error) {
            console.error("Error fetching videos:", error);
            setError("Failed to load videos. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchVideos();
        fetchAllTags();
    }, [fetchVideos, fetchAllTags]);

    useEffect(() => {
        setTagSearchQuery("");
    }, [selectedVideo?.contentId]);

    const handleApprove = async (videoId) => {
        setActionLoading(videoId);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/contents/${videoId}/approve`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                },
            );

            if (!response.ok) {
                const text = await response.text();
                const errorData = text ? JSON.parse(text) : {};
                throw new Error(errorData.error || "Failed to approve video");
            }

            fetchVideos();
            if (selectedVideo?.contentId === videoId) {
                setSelectedVideo(null);
            }
        } catch (error) {
            console.error("Error approving video:", error);
            setError(error.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleReject = async () => {
        if (!videoToReject) return;

        setActionLoading(videoToReject.contentId);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/contents/${videoToReject.contentId}/reject`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ reason: rejectReason }),
                },
            );

            if (!response.ok) {
                const text = await response.text();
                const errorData = text ? JSON.parse(text) : {};
                throw new Error(errorData.error || "Failed to reject video");
            }

            fetchVideos();
            if (selectedVideo?.contentId === videoToReject.contentId) {
                setSelectedVideo(null);
            }
            setShowRejectModal(false);
            setVideoToReject(null);
            setRejectReason("");
        } catch (error) {
            console.error("Error rejecting video:", error);
            setError(error.message);
        } finally {
            setActionLoading(null);
        }
    };

    const openRejectModal = (video) => {
        setVideoToReject(video);
        setRejectReason("");
        setShowRejectModal(true);
    };

    const handleRemoveTag = async (contentId, tagId) => {
        setRemovingTag(tagId);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/contents/${contentId}/tags/${tagId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                },
            );

            if (!response.ok) {
                const text = await response.text();
                const errorData = text ? JSON.parse(text) : {};
                throw new Error(errorData.error || "Failed to remove tag");
            }

            // Update local state to remove the tag
            if (selectedVideo?.contentId === contentId) {
                setSelectedVideo({
                    ...selectedVideo,
                    tagIds: selectedVideo.tagIds.filter((id) => id !== tagId),
                });
            }

            // Update videos list
            setVideos(
                videos.map((video) => {
                    if (video.contentId === contentId) {
                        return {
                            ...video,
                            tagIds: video.tagIds.filter((id) => id !== tagId),
                        };
                    }
                    return video;
                }),
            );
        } catch (error) {
            console.error("Error removing tag:", error);
            setError(error.message);
        } finally {
            setRemovingTag(null);
        }
    };

    const handleAddTag = async (contentId, tagId) => {
        if (!tagId || addingTag) return;

        const targetVideo =
            selectedVideo?.contentId === contentId
                ? selectedVideo
                : videos.find((video) => video.contentId === contentId);

        const existingTag = allTags.find((tag) => tag.tagId === tagId);
        if (!existingTag) {
            setError("Failed to add tag: tag not found");
            return;
        }

        if (
            targetVideo?.tagIds?.includes(tagId) ||
            targetVideo?.tagIds?.some((id) => id === tagId)
        ) {
            return;
        }

        setError(null);
        setAddingTag(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/contents/${contentId}/tags`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ tagId }),
                },
            );

            if (!response.ok) {
                const text = await response.text();
                console.error("Add tag error response:", text);
                throw new Error(text || "Failed to add tag");
            }

            const returnedTagId = (await response.text()).trim();
            if (!returnedTagId) {
                throw new Error("Failed to add tag: empty tag ID returned");
            }
            console.log("Tag added with ID:", returnedTagId);

            // Add to tag cache
            if (existingTag) {
                tagCache.set(returnedTagId, {
                    ...existingTag,
                    tagId: returnedTagId,
                });
            }

            // Update local state to add the tag
            setSelectedVideo((prev) => {
                if (!prev || prev.contentId !== contentId) return prev;
                if ((prev.tagIds || []).includes(returnedTagId)) return prev;
                return {
                    ...prev,
                    tagIds: [...(prev.tagIds || []), returnedTagId],
                };
            });

            // Update videos list
            setVideos((prevVideos) =>
                prevVideos.map((video) => {
                    if (video.contentId !== contentId) return video;
                    if ((video.tagIds || []).includes(returnedTagId))
                        return video;
                    return {
                        ...video,
                        tagIds: [...(video.tagIds || []), returnedTagId],
                    };
                }),
            );
        } catch (error) {
            console.error("Error adding tag:", error);
            setError(error.message);
        } finally {
            setAddingTag(false);
        }
    };

    const dropZoneRef = useRef(null);

    const isOverDropZone = (x, y) => {
        if (!dropZoneRef.current) return false;
        const rect = dropZoneRef.current.getBoundingClientRect();
        return (
            x >= rect.left &&
            x <= rect.right &&
            y >= rect.top &&
            y <= rect.bottom
        );
    };

    const handleDragStop = (e, tag) => {
        // react-draggable passes MouseEvent or TouchEvent
        const mouseEvent = e.sourceEvent || e;
        const x =
            mouseEvent?.clientX || mouseEvent?.changedTouches?.[0]?.clientX;
        const y =
            mouseEvent?.clientY || mouseEvent?.changedTouches?.[0]?.clientY;

        if (x && y && isOverDropZone(x, y) && selectedVideo) {
            handleAddTag(selectedVideo.contentId, tag.tagId);
        }
        setDragOverTags(false);
    };

    const handleDrag = (e) => {
        const mouseEvent = e.sourceEvent || e;
        const x =
            mouseEvent?.clientX || mouseEvent?.changedTouches?.[0]?.clientX;
        const y =
            mouseEvent?.clientY || mouseEvent?.changedTouches?.[0]?.clientY;
        if (x && y) {
            setDragOverTags(isOverDropZone(x, y));
        }
    };

    const getAvailableTags = () => {
        if (!selectedVideo?.tagIds) return allTags;
        return allTags.filter(
            (tag) => !selectedVideo.tagIds.includes(tag.tagId),
        );
    };

    const getFilteredAvailableTags = () => {
        const availableTags = getAvailableTags();
        const query = tagSearchQuery.trim().toLowerCase();
        if (!query) return availableTags;

        return availableTags.filter((tag) =>
            (tag.tagName || "").toLowerCase().includes(query),
        );
    };

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const renderContent = () => {
        // Loading state
        if (loading && videos.length === 0) {
            return (
                <div className="flex flex-col items-center justify-center py-24">
                    <Loader2 className="w-10 h-10 animate-spin text-cyan-accent mb-4" />
                    <p className="text-text-secondary">Loading videos...</p>
                </div>
            );
        }

        // Empty state
        if (videos.length === 0) {
            return (
                <div className="flex flex-col items-center justify-center py-24">
                    <Play className="w-16 h-16 text-text-secondary mb-4" />
                    <p className="text-text-secondary text-lg">
                        "No pending videos for review"
                    </p>
                </div>
            );
        }

        // Video grid
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
                {videos.map((video) => (
                    <div
                        key={video.contentId}
                        className="bg-dark-sidebar border border-dark-border rounded-lg overflow-hidden hover:border-dark-hover transition"
                    >
                        {/* Video Preview */}
                        <div
                            className="relative aspect-video bg-dark-bg cursor-pointer group"
                            onClick={() => setSelectedVideo(video)}
                        >
                            <video
                                src={video.url}
                                className="w-full h-full object-cover"
                                muted
                                preload="metadata"
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                <Eye className="w-8 h-8 text-white" />
                            </div>
                            <div className="absolute top-2 right-2">
                                <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-yellow-900 text-yellow-200">
                                    <Clock className="w-3 h-3" />
                                    Pending
                                </span>
                            </div>
                        </div>

                        {/* Video Info */}
                        <div className="p-4">
                            <h3 className="font-semibold text-white truncate mb-1">
                                {video.contentName || "Untitled Video"}
                            </h3>
                            <p className="text-sm text-text-secondary line-clamp-2 mb-2">
                                {video.contentDesc || "No description"}
                            </p>
                            <div className="mb-2">
                                <UploaderInfo userId={video.userId} />
                            </div>
                            {video.tagIds && video.tagIds.length > 0 && (
                                <div className="flex gap-1 mb-2">
                                    {video.tagIds.slice(0, 2).map((tagId) => (
                                        <TagPill key={tagId} tagId={tagId} />
                                    ))}
                                    {video.tagIds.length > 2 && (
                                        <span className="text-xs text-text-muted">
                                            +{video.tagIds.length - 2} more
                                        </span>
                                    )}
                                </div>
                            )}
                            <p className="text-xs text-text-muted mb-4">
                                Submitted: {formatDate(video.createdAt)}
                            </p>

                            {/* Action Buttons */}
                            <div className="flex gap-2">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleApprove(video.contentId);
                                    }}
                                    disabled={actionLoading === video.contentId}
                                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {actionLoading === video.contentId ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <>
                                            <Check className="w-4 h-4" />
                                            Approve
                                        </>
                                    )}
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        openRejectModal(video);
                                    }}
                                    disabled={actionLoading === video.contentId}
                                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <X className="w-4 h-4" />
                                    Reject
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="bg-black text-white min-h-screen">
            <div className="p-8">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <h1 className="text-3xl font-bold mb-2">Video Review</h1>
                    <p className="text-text-secondary mb-6">
                        Review and moderate pending video submissions and flagged content
                    </p>

                    {/* Tabs */}
                    <div className="flex gap-4 mb-6 border-b border-dark-border">
                        <button
                            onClick={() => setActiveTab("pending")}
                            className={`px-4 py-2 font-semibold transition ${
                                activeTab === "pending"
                                    ? "text-cyan-accent border-b-2 border-cyan-accent"
                                    : "text-text-secondary hover:text-white"
                            }`}
                        >
                            Pending Submissions
                        </button>
                        <button
                            onClick={() => setActiveTab("flagged")}
                            className={`px-4 py-2 font-semibold transition ${
                                activeTab === "flagged"
                                    ? "text-cyan-accent border-b-2 border-cyan-accent"
                                    : "text-text-secondary hover:text-white"
                            }`}
                        >
                            Flagged Content
                        </button>
                        <button
                            onClick={() => setActiveTab("all")}
                            className={`px-4 py-2 font-semibold transition ${
                                activeTab === "all"
                                    ? "text-cyan-accent border-b-2 border-cyan-accent"
                                    : "text-text-secondary hover:text-white"
                            }`}
                        >
                            All Videos
                        </button>
                    </div>

                    {/* Content: Loading / Error / Empty / Grid */}
                    {activeTab === "pending" && renderContent()}
                    {activeTab === "flagged" && <FlaggedContentTab />}
                    {activeTab === "all" && <AllVideosTab />}
                </div>
            </div>

            {/* Video Preview Modal */}
            {selectedVideo && (
                <div
                    className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                    onClick={() => setSelectedVideo(null)}
                >
                    <div
                        className="bg-dark-sidebar border border-dark-border rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 border-b border-dark-border">
                            <h2 className="text-xl font-bold">Video Preview</h2>
                            <button
                                onClick={() => setSelectedVideo(null)}
                                className="text-text-secondary hover:text-white transition"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Video Player */}
                        <div className="aspect-video bg-black">
                            {selectedVideo.url ? (
                                <video
                                    src={selectedVideo.url}
                                    controls
                                    className="w-full h-full"
                                    autoPlay
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-text-secondary">
                                    <Play className="w-16 h-16" />
                                    <p className="ml-4">
                                        Video preview not available
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Video Details */}
                        <div className="p-6">
                            <div className="flex items-start justify-between mb-2">
                                <h3 className="text-2xl font-bold">
                                    {selectedVideo.contentName ||
                                        "Untitled Video"}
                                </h3>
                                <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-yellow-900 text-yellow-200">
                                    <Clock className="w-3 h-3" />
                                    Pending
                                </span>
                            </div>

                            <div className="mb-4">
                                <UploaderInfo userId={selectedVideo.userId} />
                            </div>

                            {selectedVideo.contentDesc && (
                                <div className="mb-4">
                                    <h4 className="text-sm font-semibold text-text-secondary mb-1">
                                        Description
                                    </h4>
                                    <p className="text-white">
                                        {selectedVideo.contentDesc}
                                    </p>
                                </div>
                            )}

                            <div className="mb-4">
                                <h4 className="text-sm font-semibold text-text-secondary mb-2">
                                    Video Tags
                                </h4>
                                <div
                                    ref={dropZoneRef}
                                    className={`min-h-15 p-3 rounded border-2 border-dashed transition ${
                                        dragOverTags
                                            ? "border-cyan-500 bg-cyan-900/20"
                                            : "border-dark-border bg-dark-bg/50"
                                    }`}
                                >
                                    {selectedVideo.tagIds &&
                                    selectedVideo.tagIds.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                            {selectedVideo.tagIds.map(
                                                (tagId) => (
                                                    <TagPill
                                                        key={tagId}
                                                        tagId={tagId}
                                                        onRemove={(tid) =>
                                                            handleRemoveTag(
                                                                selectedVideo.contentId,
                                                                tid,
                                                            )
                                                        }
                                                        removing={
                                                            removingTag ===
                                                            tagId
                                                        }
                                                    />
                                                ),
                                            )}
                                            {addingTag && (
                                                <div className="flex items-center gap-2 mt-2">
                                                    <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-text-muted text-sm text-center">
                                            {dragOverTags
                                                ? "Drop tag here"
                                                : "Drag tags here to add"}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mb-4">
                                <h4 className="text-sm font-semibold text-text-secondary mb-2">
                                    Available Tags
                                </h4>
                                <div className="mb-2">
                                    <input
                                        type="text"
                                        value={tagSearchQuery}
                                        onChange={(e) =>
                                            setTagSearchQuery(e.target.value)
                                        }
                                        placeholder="Search tags..."
                                        className="w-full px-3 py-2 rounded bg-dark-bg/60 border border-dark-border text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-cyan-500"
                                    />
                                </div>
                                <div
                                    className={`relative flex flex-wrap gap-2 p-2 bg-dark-bg/30 rounded border border-dark-border ${isDragging ? "overflow-visible" : "max-h-32 overflow-y-auto"}`}
                                >
                                    {getFilteredAvailableTags().length > 0 ? (
                                        getFilteredAvailableTags().map((tag) => (
                                            <DraggableTag
                                                key={tag.tagId}
                                                tag={tag}
                                                onDrag={handleDrag}
                                                onStop={handleDragStop}
                                                onDragStart={() =>
                                                    setIsDragging(true)
                                                }
                                                onDragEnd={() =>
                                                    setIsDragging(false)
                                                }
                                            />
                                        ))
                                    ) : (
                                        <p className="text-text-muted text-sm">
                                            {tagSearchQuery.trim()
                                                ? "No tags match your search"
                                                : "No more tags available"}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="text-sm mb-6">
                                <span className="text-text-secondary">
                                    Submitted:
                                </span>
                                <span className="ml-2 text-white">
                                    {formatDate(selectedVideo.createdAt)}
                                </span>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-4 pt-4 border-t border-dark-border">
                                <button
                                    onClick={() =>
                                        handleApprove(selectedVideo.contentId)
                                    }
                                    disabled={
                                        actionLoading ===
                                        selectedVideo.contentId
                                    }
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded bg-green-600 hover:bg-green-700 text-white font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {actionLoading ===
                                    selectedVideo.contentId ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <>
                                            <Check className="w-5 h-5" />
                                            Approve Video
                                        </>
                                    )}
                                </button>
                                <button
                                    onClick={() =>
                                        openRejectModal(selectedVideo)
                                    }
                                    disabled={
                                        actionLoading ===
                                        selectedVideo.contentId
                                    }
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded bg-red-600 hover:bg-red-700 text-white font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <X className="w-5 h-5" />
                                    Reject Video
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Reject Modal */}
            {showRejectModal && videoToReject && (
                <div
                    className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                    onClick={() => {
                        setShowRejectModal(false);
                        setVideoToReject(null);
                    }}
                >
                    <div
                        className="bg-dark-sidebar border border-dark-border rounded-lg w-full max-w-md p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 className="text-xl font-bold mb-4">Reject Video</h2>
                        <p className="text-text-secondary mb-4">
                            Are you sure you want to reject "
                            {videoToReject.contentName || "Untitled Video"}"?
                        </p>

                        <div className="mb-6">
                            <label className="block text-sm font-medium text-text-secondary mb-2">
                                Rejection Reason (optional)
                            </label>
                            <textarea
                                value={rejectReason}
                                onChange={(e) =>
                                    setRejectReason(e.target.value)
                                }
                                placeholder="Enter a reason for rejection..."
                                className="w-full px-4 py-3 bg-dark-bg border border-dark-border rounded-lg text-white placeholder-text-muted focus:outline-none focus:border-cyan-accent resize-none"
                                rows={3}
                            />
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => {
                                    setShowRejectModal(false);
                                    setVideoToReject(null);
                                }}
                                className="flex-1 px-4 py-2 rounded bg-dark-bg border border-dark-border text-white hover:bg-dark-hover transition"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleReject}
                                disabled={
                                    actionLoading === videoToReject.contentId
                                }
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded bg-red-600 hover:bg-red-700 text-white font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {actionLoading === videoToReject.contentId ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    "Confirm Reject"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Error Modal */}
            {error && (
                <div
                    className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                    onClick={() => setError(null)}
                >
                    <div
                        className="bg-red-950 border border-red-500 rounded-lg w-full max-w-md p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                                <X className="w-5 h-5 text-red-500" />
                            </div>
                            <h2 className="text-xl font-bold text-red-500">
                                Error
                            </h2>
                        </div>
                        <p className="text-red-200 mb-6">{error}</p>
                        <button
                            onClick={() => setError(null)}
                            className="w-full px-4 py-2 rounded bg-red-600/70 hover:bg-red-700/70 text-white font-semibold transition"
                        >
                            Dismiss
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
