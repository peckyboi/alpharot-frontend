import React, { useState, useEffect, useRef } from "react";
import { deleteContentHard, getUserContents, updateContent } from "../../services/contentService.js";
import { getTagById, getTags, getTagsByName } from "../../services/tagService";

export default function ContributedGrid({ userId, onVideosCountChange }) {
    // data store
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);

    // states for editing
    const [newTitle, setNewTitle] = useState("");
    const [newDescription, setNewDescription] = useState("");
    const [editingVideo, setEditingVideo] = useState(null);
    const [editTags, setEditTags] = useState([]);
    const [tagInput, setTagInput] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [tagNameById, setTagNameById] = useState({});
    const [tagSuggestions, setTagSuggestions] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [isLoadingTags, setIsLoadingTags] = useState(false);
    const searchTimeoutRef = useRef(null);

    // state for deletion
    const [deletingVideoId, setDeletingVideoId] = useState(null); // stores id of video to delete

    const [viewingVideo, setViewingVideo] = useState(null);

    useEffect(() => {
        if (userId) {
            fetchUserVideos();
        }
    }, [userId]); // if userId change run again

    useEffect(() => {
        if (loading) return;
        if (typeof onVideosCountChange === "function") {
            onVideosCountChange(videos.length);
        }
    }, [videos, loading, onVideosCountChange]);

    useEffect(() => {
        const loadTagMap = async () => {
            try {
                const response = await getTags();
                const map = {};
                (response.data || []).forEach(tag => {
                    map[tag.tagId] = tag.tagName;
                });
                setTagNameById(map);
            } catch (err) {
                console.error("Error loading tags", err.response?.data || err.message);
            }
        };

        loadTagMap();
    }, []);

    // Throttled search for tags - triggers 3 seconds after user stops typing
    useEffect(() => {
        if (!editingVideo) return;

        if (tagInput.trim().length > 0) {
            if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

            // Set new timeout for 3 seconds
            searchTimeoutRef.current = setTimeout(async () => {
                setIsLoadingTags(true);
                try {
                    const response = await getTagsByName(tagInput.trim());
                    const suggestions = Array.isArray(response.data) ? response.data : [];
                    setTagSuggestions(suggestions);
                    setShowDropdown(suggestions.length > 0);
                } catch (err) {
                    console.error("Error fetching tag suggestions", err.response?.data || err.message);
                    setTagSuggestions([]);
                    setShowDropdown(false);
                } finally {
                    setIsLoadingTags(false);
                }
            }, 1000); // 3 seconds throttle
        } else {
            setTagSuggestions([]);
            setShowDropdown(false);
        }

        // Cleanup function
        return () => {
            if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
        };
    }, [tagInput, editingVideo]);


    const ensureTagMap = async () => {
        const response = await getTags();
        const map = {};
        (response.data || []).forEach(tag => {
            map[tag.tagId] = tag.tagName;
        });
        setTagNameById(map);
        return map;
    };

    const resolveTagNamesFromIds = async (tagIds) => {
        if (!Array.isArray(tagIds) || tagIds.length === 0) return [];

        const map = await ensureTagMap();
        const missingIds = tagIds.filter(tagId => !map[tagId]);
        let mergedMap = map;

        if (missingIds.length > 0) {
            const fetched = await Promise.all(missingIds.map(id => getTagById(id)));
            mergedMap = { ...map };
            fetched.forEach(res => {
                const tagId = res?.data?.tagId;
                const tagName = res?.data?.tagName;
                if (tagId && tagName) {
                    mergedMap[tagId] = tagName;
                }
            });
            setTagNameById(mergedMap);
        }

        return tagIds
            .map(tagId => mergedMap[tagId])
            .filter(Boolean)
            .map(name => name.toString().trim().toLowerCase());
    };

    const fetchUserVideos = async () => {
        setLoading(true);
        try {
            const response = await getUserContents(userId);
            setVideos(response.data);
        } catch (err) {
            console.error("Error fetching videos", err.response?.data || err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!deletingVideoId) return;
        try {
            // If successful, remove it from the React state instantly so the UI updates
            await deleteContentHard(deletingVideoId);
            setVideos(videos.filter(v => v.contentId !== deletingVideoId));
            setDeletingVideoId(null); // Close the modal
        } catch (err) {
            console.error("Error deleting video:", err.response?.data || err.message);
            alert("Failed to delete video. " + (err.response?.data || ""));
        }
    };

    const addTag = () => {
        const t = tagInput.trim().toLowerCase();
        if (!t) return;
        if (!editTags.includes(t)) setEditTags(prev => [...prev, t]);
        setTagInput("");
        setShowDropdown(false);
        setTagSuggestions([]);
    };

    const removeTag = (tagToRemove) => {
        setEditTags(prev => prev.filter(t => t !== tagToRemove));
    };

    const handleSelectTag = (tagName) => {
        const normalized = tagName.trim().toLowerCase();

        if (!editTags.includes(normalized)) {
            setEditTags(prev => [...prev, normalized]);
        }
        setTagInput("");
        setShowDropdown(false);
        setTagSuggestions([]);
    };

    const onTagKeyDown = (e) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addTag();
        }
    };

    const extractEditableTags = (rawTags) => {
        if (!rawTags) return [];

        // Handle array tags: [{ tagName }], ["tag"], etc.
        if (Array.isArray(rawTags)) {
            return rawTags
                .map(t => {
                    if (typeof t === "string") return t;
                    if (t && typeof t === "object") return t.tagName || t.name || "";
                    return "";
                })
                .map(t => t.toString().trim().toLowerCase())
                .filter(Boolean);
        }

        // Handle comma-separated string tags.
        if (typeof rawTags === "string") {
            return rawTags
                .split(",")
                .map(t => t.trim().toLowerCase())
                .filter(Boolean);
        }

        // Handle single object tag.
        if (typeof rawTags === "object") {
            const one = rawTags.tagName || rawTags.name || "";
            return one ? [one.toString().trim().toLowerCase()] : [];
        }

        return [];
    };

    const handleUpdateVideo = async () => {
        if (!editingVideo) return;

        const tagArray = editTags
            .map(t => t.trim())
            .filter(t => t.length > 0);

        const currentTagArray = extractEditableTags(editingVideo.tags);

        const normalizeTags = tags =>
            [...tags]
                .map(t => t.toLowerCase())
                .sort();

        const tagsChanged =
            JSON.stringify(normalizeTags(tagArray)) !==
            JSON.stringify(normalizeTags(currentTagArray));

        const titleChanged = (newTitle || "").trim() !== (editingVideo.contentName || "").trim();
        const descriptionChanged = (newDescription || "").trim() !== (editingVideo.contentDesc || "").trim();

        if (!titleChanged && !descriptionChanged && !tagsChanged) {
            setEditingVideo(null);
            setSuccessMessage("No changes detected.");
            return;
        }

        try {
            const payload = {
                contentName: newTitle.trim(),
                contentDesc: newDescription.trim(),
                url: editingVideo.url,
            };

            if (tagsChanged) {
                payload.tags = editTags;
            }

            const response = await updateContent(editingVideo.contentId, payload);

            if (response.data) {
                setVideos(videos.map(v => (v.contentId === response.data.contentId ? response.data : v)));
                setEditingVideo(null);
                setSuccessMessage("Video details updated successfully.");
            }
        } catch (err) {
            console.error("Error updating video:", err.response?.data || err.message);
            alert("Failed to update video");
        }
    };

    useEffect(() => {
        if (!successMessage) return;
        const timer = setTimeout(() => setSuccessMessage(""), 2500);
        return () => clearTimeout(timer);
    }, [successMessage]);

    // checks
    if (loading) return <div className="text-gray-400 animate-pulse text-center py-10">Loading your videos...</div>;
    if (videos.length === 0) return <div className="text-gray-400 text-center py-10">No videos uploaded yet.</div>;

    // main grid
    return (
        <div className="w-full animate-fade-in pb-10">
            {successMessage && (
                <div className="mb-4 rounded bg-green-600/20 border border-green-500/40 text-green-300 px-4 py-2 text-sm">
                    {successMessage}
                </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 w-full">
                {videos.map(video => (
                    <div
                        key={video.contentId}
                        className="relative group bg-gray-900 rounded-lg overflow-hidden border border-gray-800 aspect-9/16 flex flex-col shadow-lg cursor-pointer"
                        onMouseEnter={e => {
                            const vid = e.currentTarget.querySelector("video");
                            if (vid) vid.play().catch(() => {});
                        }}
                        onMouseLeave={e => {
                            const vid = e.currentTarget.querySelector("video");
                            if (vid) {
                                vid.pause();
                                vid.currentTime = 0;
                            }
                        }}
                        // to open the videos
                        onClick={() => setViewingVideo(video)}
                    >
                        {/* status badge always visible */}
                        <div className="absolute top-2 left-2 z-20">
                            {video.status === "PENDING" ? (
                                <span className="bg-yellow-500/90 text-black text-xs font-bold px-2 py-1 rounded shadow">Pending</span>
                            ) : video.status === "DENIED" ? (
                                <span className="bg-red-500/90 text-white text-xs font-bold px-2 py-1 rounded shadow">Rejected</span>
                            ) : (
                                <span className="bg-green-500/90 text-black text-xs font-bold px-2 py-1 rounded shadow">Approved</span>
                            )}
                        </div>

                        {/* video thumbnail */}
                        <video
                            src={`${video.url}#t=0.001`}
                            className="w-full h-full object-cover"
                            preload="metadata"
                            muted
                            playsInline
                            loop
                        />

                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between z-10">
                            {/* action icons */}
                            <div className="flex justify-end p-2 gap-2">
                                {/* ensures only pending can edit the video */}
                                {video.status === "PENDING" && (
                                    <button
                                        onClick={async e => {
                                            e.stopPropagation(); // to stop clicking icon then video open
                                            setEditingVideo(video);
                                            setNewTitle(video.contentName || "");
                                            setNewDescription(video.contentDesc || "");

                                            const currentTags = video.tags?.length ? extractEditableTags(video.tags) : [];
                                            if (!video.tags?.length && (video.tagIds || []).length > 0) {
                                                try {
                                                    const names = await resolveTagNamesFromIds(video.tagIds || []);
                                                    setEditTags(names);
                                                } catch (err) {
                                                    console.error("Error resolving tag names", err.response?.data || err.message);
                                                    setEditTags([]);
                                                }
                                            } else {
                                                setEditTags(currentTags);
                                            }
                                            setTagInput("");
                                        }}
                                        className="bg-black/60 hover:bg-cyan-500 text-white p-2 rounded-full backdrop-blur-sm transition-colors"
                                        title="Edit Video"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.89 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.89l10.652-10.652zM16.862 4.487L19.5 7.125" />
                                        </svg>
                                    </button>
                                )}

                                <button
                                    onClick={e => {
                                        e.stopPropagation(); // Prevents opening the video
                                        setDeletingVideoId(video.contentId);
                                    }}
                                    className="bg-black/60 hover:bg-red-500 text-white p-2 rounded-full backdrop-blur-sm transition-colors"
                                    title="Delete Video"
                                >
                                    {/* delete button */}
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                    </svg>
                                </button>
                            </div>

                            {/* play button */}
                            <div className="flex-1 flex items-center justify-center">
                                <div className="bg-black/40 rounded-full p-4 backdrop-blur-sm shadow-xl">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-white ml-1">
                                        <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                                    </svg>
                                </div>
                            </div>

                            {/* title */}
                            <div className="flex flex-col gap-1 p-4 bg-linear-to-t from-black via-black/70 to-transparent">
                                <span className="text-white font-semibold truncate">{video.contentName}</span>
                                <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto pr-1 custom-scrollbar">
                                    {video.tags?.map((tag, idx) => (
                                        <span key={idx} className="text-xs bg-gray-800/80 text-gray-300 px-2 py-1 rounded-full border border-gray-600 backdrop-blur-sm">
                                            #{tag.tagName || tag}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            {viewingVideo && (
                <div className="fixed inset-0 bg-black/95 flex flex-col items-center justify-center z-50 p-4 animate-fade-in">
                    {/* video player */}
                    <div className="relative w-full max-w-sm aspect-9/16 bg-black rounded-lg overflow-hidden border border-gray-800 shadow-2xl">
                        <button
                            onClick={() => setViewingVideo(null)}
                            className="absolute top-4 right-4 bg-black/50 hover:bg-black/80 backdrop-blur-sm text-white p-2 rounded-full transition cursor-pointer z-50 border border-gray-600/50"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>

                        <video src={viewingVideo.url} controls autoPlay className="w-full h-full object-contain" />
                    </div>
                </div>
            )}
            {editingVideo && (
                <div className="fixed inset-0 bg-black/80 flex items-start sm:items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">
                    <div className="bg-gray-900 p-6 rounded-lg max-w-md w-full border border-gray-700 shadow-2xl max-h-[90vh] flex flex-col">
                        <div className="overflow-y-auto pr-1 custom-scrollbar">
                            <h2 className="text-xl font-bold mb-4 text-white">Edit Video</h2>

                            <label className="block text-sm text-gray-300 mb-2">Video Title</label>
                            <input
                                type="text"
                                value={newTitle}
                                onChange={e => setNewTitle(e.target.value)}
                                className="w-full bg-black border border-gray-700 text-white p-3 rounded mb-4 focus:outline-none focus:border-cyan-500 transition"
                                placeholder="Enter video title"
                            />

                            <label className="block text-sm text-gray-300 mb-2">Video Description</label>
                            <textarea
                                value={newDescription}
                                onChange={e => setNewDescription(e.target.value)}
                                className="w-full bg-black border border-gray-700 text-white p-3 rounded mb-4 focus:outline-none focus:border-cyan-500 transition"
                                placeholder="Enter video description"
                                rows={4}
                            />

                            <label className="block text-sm text-gray-300 mb-2">Tags</label>
                            <p className="text-sm text-gray-400 mb-3">
                                Current attached tags are shown below. You can remove existing tags and add new ones.
                            </p>
                            <div className="flex flex-wrap gap-2 mb-3 max-h-24 overflow-y-auto pr-1 custom-scrollbar">
                                {editTags.map(tag => (
                                    <span
                                        key={tag}
                                        className="flex items-center gap-1.5 bg-gray-800 text-gray-300 text-sm px-3 py-1.5 rounded-md border border-gray-700"
                                    >
                                        {tag}
                                        <button
                                            type="button"
                                            onClick={() => removeTag(tag)}
                                            className="text-gray-500 hover:text-white transition-colors cursor-pointer"
                                            aria-label={`Remove tag ${tag}`}
                                        >
                                            x
                                        </button>
                                    </span>
                                ))}
                            </div>
                            {editTags.length === 0 && (
                                <p className="text-xs text-gray-500 mb-3">No tags currently attached.</p>
                            )}
                            <div className="relative">
                                <input
                                    type="text"
                                    value={tagInput}
                                    onChange={e => setTagInput(e.target.value)}
                                    onKeyDown={onTagKeyDown}
                                    onFocus={() => tagSuggestions.length > 0 && setShowDropdown(true)}
                                    onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
                                    className="w-full bg-black border border-gray-700 text-white p-3 rounded mb-1 focus:outline-none focus:border-cyan-500 transition"
                                    placeholder="Search/add tag and press Enter"
                                />

                                {isLoadingTags && (
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                        <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                )}

                                {showDropdown && tagSuggestions.length > 0 && (
                                    <div className="absolute z-10 w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                        {tagSuggestions.map((tag, index) => (
                                            <div
                                                key={tag.tagId || index}
                                                onMouseDown={() => handleSelectTag(tag.tagName)}
                                                className="px-4 py-2 hover:bg-gray-700 cursor-pointer text-gray-300 text-sm border-b border-gray-700 last:border-b-0 transition-colors"
                                            >
                                                {tag.tagName}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <p className="text-xs text-gray-500 mb-4">Press Enter or comma to add a tag.</p>
                        </div>
                        <div className="sticky bottom-0 bg-gray-900 pt-4 border-t border-gray-800 flex gap-4">
                            <button onClick={() => setEditingVideo(null)} className="flex-1 bg-gray-800 text-white hover:bg-gray-700 py-2 rounded transition cursor-pointer">Cancel</button>
                            <button onClick={handleUpdateVideo} className="flex-1 bg-cyan-500 text-white hover:bg-cyan-400 py-2 rounded font-bold transition cursor-pointer shadow-lg shadow-cyan-500/20">Save Changes</button>
                        </div>
                    </div>
                </div>
            )}

            {deletingVideoId && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 animate-fade-in">
                    <div className="bg-gray-900 p-6 rounded-lg max-w-sm w-full border border-gray-700 text-center shadow-2xl">
                        <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-4">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-bold mb-2 text-white">Delete Video?</h2>
                        <p className="text-gray-400 mb-6 text-sm">This action cannot be undone. The video will be permanently removed from the database and feeds.</p>
                        <div className="flex gap-4">
                            <button onClick={() => setDeletingVideoId(null)} className="flex-1 bg-gray-800 text-white hover:bg-gray-700 py-2 rounded transition cursor-pointer">Cancel</button>
                            <button onClick={handleDelete} className="flex-1 bg-red-600 text-white hover:bg-red-500 py-2 rounded font-bold transition cursor-pointer shadow-lg shadow-red-500/20">Yes, Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
