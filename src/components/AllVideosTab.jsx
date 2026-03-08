import { useState, useEffect, useCallback } from "react";
import { getAuth } from "firebase/auth";
import { Play, Eye, Filter, X, Loader2, Tag as TagIcon, User, Calendar } from "lucide-react";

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

function TagPill({ tagId }) {
    const [tag, setTag] = useState(null);

    useEffect(() => {
        fetchTagById(tagId).then(setTag);
    }, [tagId]);

    if (!tag) return null;

    return (
        <span className="px-2 py-1 bg-cyan-900/30 text-cyan-400 rounded-full text-xs font-semibold border border-cyan-500/30">
            #{tag.tagName}
        </span>
    );
}

export default function AllVideosTab() {
    const [videos, setVideos] = useState([]);
    const [filteredVideos, setFilteredVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedVideo, setSelectedVideo] = useState(null);

    // Filters
    const [statusFilter, setStatusFilter] = useState("APPROVED");
    const [deletedFilter, setDeletedFilter] = useState("active");
    const [hiddenFilter, setHiddenFilter] = useState("visible");
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        fetchAllVideos();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [videos, statusFilter, deletedFilter, hiddenFilter, searchQuery]);

    const fetchAllVideos = async () => {
        setLoading(true);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents`, {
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

        // Hidden filter
        if (hiddenFilter === "visible") {
            filtered = filtered.filter(v => !v.isHidden);
        } else if (hiddenFilter === "hidden") {
            filtered = filtered.filter(v => v.isHidden);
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

    const handleHideVideo = async (contentId) => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${contentId}/hide`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                fetchAllVideos();
                setSelectedVideo(null);
            }
        } catch (error) {
            console.error("Error hiding video:", error);
        }
    };

    const handleUnhideVideo = async (contentId) => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${contentId}/unhide`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                fetchAllVideos();
                setSelectedVideo(null);
            }
        } catch (error) {
            console.error("Error unhiding video:", error);
        }
    };

    const handleDeleteVideo = async (contentId) => {
        if (!confirm("Are you sure you want to delete this video?")) return;

        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(`${API_URL}/contents/${contentId}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (response.ok) {
                fetchAllVideos();
                setSelectedVideo(null);
            }
        } catch (error) {
            console.error("Error deleting video:", error);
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

                    {/* Hidden */}
                    <div>
                        <label className="block text-sm text-text-secondary mb-1">Visibility</label>
                        <select
                            value={hiddenFilter}
                            onChange={(e) => setHiddenFilter(e.target.value)}
                            className="w-full bg-dark-bg border border-dark-border text-white px-3 py-2 rounded cursor-pointer focus:outline-none focus:border-cyan-accent"
                        >
                            <option value="all">All</option>
                            <option value="visible">Visible</option>
                            <option value="hidden">Hidden</option>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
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
                                    {video.isHidden && (
                                        <span className="px-2 py-0.5 rounded text-xs font-semibold border bg-purple-900/20 text-purple-400 border-purple-500">
                                            Hidden
                                        </span>
                                    )}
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
                                <div>
                                    <p className="text-sm text-text-secondary">Visibility</p>
                                    <p className="text-white">
                                        {selectedVideo.isHidden ? "Hidden" : "Visible"}
                                        {selectedVideo.isDeleted && " (Deleted)"}
                                    </p>
                                </div>
                            </div>

                            {selectedVideo.contentDesc && (
                                <div className="mb-4">
                                    <h4 className="text-sm font-semibold text-text-secondary mb-1">Description</h4>
                                    <p className="text-white">{selectedVideo.contentDesc}</p>
                                </div>
                            )}

                            {selectedVideo.tagIds && selectedVideo.tagIds.length > 0 && (
                                <div className="mb-6">
                                    <h4 className="text-sm font-semibold text-text-secondary mb-2">Tags</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedVideo.tagIds.map((tagId) => (
                                            <TagPill key={tagId} tagId={tagId} />
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-3 pt-4 border-t border-dark-border">
                                {!selectedVideo.isHidden ? (
                                    <button
                                        onClick={() => handleHideVideo(selectedVideo.contentId)}
                                        className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded font-semibold transition"
                                    >
                                        Hide Video
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => handleUnhideVideo(selectedVideo.contentId)}
                                        className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-semibold transition"
                                    >
                                        Unhide Video
                                    </button>
                                )}
                                <button
                                    onClick={() => handleDeleteVideo(selectedVideo.contentId)}
                                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-semibold transition"
                                >
                                    Delete Video
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
