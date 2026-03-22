import React, { useState, useEffect, useRef } from "react";
import { deleteContent, getUserContents, updateContent } from "../../services/contentService.js";
import { getTagById, getTags, getTagsByName } from "../../services/tagService";
import { Button } from "@/components/retroui/Button";
import { Badge } from "@/components/retroui/Badge";
import { Text } from "@/components/retroui/Text";
import { Input } from "@/components/retroui/Input";
import { Label } from "@/components/retroui/Label";
import { Loader } from "@/components/retroui/Loader";
import { toast } from "sonner";
import { X, Pencil, Trash2 } from "lucide-react";

export default function ContributedGrid({ userId, onVideosCountChange }) {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);

    const [newTitle, setNewTitle] = useState("");
    const [newDescription, setNewDescription] = useState("");
    const [editingVideo, setEditingVideo] = useState(null);
    const [editTags, setEditTags] = useState([]);
    const [tagInput, setTagInput] = useState("");
    const [tagNameById, setTagNameById] = useState({});
    const [tagSuggestions, setTagSuggestions] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [isLoadingTags, setIsLoadingTags] = useState(false);
    const searchTimeoutRef = useRef(null);

    const [deletingVideoId, setDeletingVideoId] = useState(null);
    const [viewingVideo, setViewingVideo] = useState(null);

    useEffect(() => {
        if (userId) fetchUserVideos();
    }, [userId]);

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
                (response.data || []).forEach(tag => { map[tag.tagId] = tag.tagName; });
                setTagNameById(map);
            } catch (err) {
                console.error("Error loading tags", err.response?.data || err.message);
            }
        };
        loadTagMap();
    }, []);

    useEffect(() => {
        if (!editingVideo) return;

        if (tagInput.trim().length > 0) {
            if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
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
            }, 1000);
        } else {
            setTagSuggestions([]);
            setShowDropdown(false);
        }

        return () => { if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current); };
    }, [tagInput, editingVideo]);

    const ensureTagMap = async () => {
        const response = await getTags();
        const map = {};
        (response.data || []).forEach(tag => { map[tag.tagId] = tag.tagName; });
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
                if (tagId && tagName) mergedMap[tagId] = tagName;
            });
            setTagNameById(mergedMap);
        }
        return tagIds.map(tagId => mergedMap[tagId]).filter(Boolean).map(name => name.toString().trim().toLowerCase());
    };

    const fetchUserVideos = async () => {
        setLoading(true);
        try {
            const response = await getUserContents(userId);
            // Only show APPROVED, PENDING, DENIED — exclude AI and any other statuses
            const filtered = (response.data || []).filter(v =>
                v.status === "APPROVED" || v.status === "PENDING" || v.status === "DENIED"
            );
            setVideos(filtered);
        } catch (err) {
            console.error("Error fetching videos", err.response?.data || err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!deletingVideoId) return;
        try {
            await deleteContent(deletingVideoId);
            setVideos(videos.filter(v => v.contentId !== deletingVideoId));
            setDeletingVideoId(null);
            toast.success("Video deleted successfully.");
        } catch (err) {
            console.error("Error deleting video:", err.response?.data || err.message);
            toast.error("Failed to delete video.");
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

    const removeTag = (tagToRemove) => setEditTags(prev => prev.filter(t => t !== tagToRemove));

    const handleSelectTag = (tagName) => {
        const normalized = tagName.trim().toLowerCase();
        if (!editTags.includes(normalized)) setEditTags(prev => [...prev, normalized]);
        setTagInput("");
        setShowDropdown(false);
        setTagSuggestions([]);
    };

    const onTagKeyDown = (e) => {
        if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(); }
    };

    const extractEditableTags = (rawTags) => {
        if (!rawTags) return [];
        if (Array.isArray(rawTags)) {
            return rawTags.map(t => {
                if (typeof t === "string") return t;
                if (t && typeof t === "object") return t.tagName || t.name || "";
                return "";
            }).map(t => t.toString().trim().toLowerCase()).filter(Boolean);
        }
        if (typeof rawTags === "string") return rawTags.split(",").map(t => t.trim().toLowerCase()).filter(Boolean);
        if (typeof rawTags === "object") {
            const one = rawTags.tagName || rawTags.name || "";
            return one ? [one.toString().trim().toLowerCase()] : [];
        }
        return [];
    };

    const handleUpdateVideo = async () => {
        if (!editingVideo) return;
        const tagArray = editTags.map(t => t.trim()).filter(t => t.length > 0);
        const currentTagArray = extractEditableTags(editingVideo.tags);
        const normalizeTags = tags => [...tags].map(t => t.toLowerCase()).sort();
        const tagsChanged = JSON.stringify(normalizeTags(tagArray)) !== JSON.stringify(normalizeTags(currentTagArray));
        const titleChanged = (newTitle || "").trim() !== (editingVideo.contentName || "").trim();
        const descriptionChanged = (newDescription || "").trim() !== (editingVideo.contentDesc || "").trim();

        if (!titleChanged && !descriptionChanged && !tagsChanged) {
            setEditingVideo(null);
            toast.info("No changes detected.");
            return;
        }

        try {
            const payload = {
                contentName: newTitle.trim(),
                contentDesc: newDescription.trim(),
                url: editingVideo.url,
            };
            if (tagsChanged) payload.tags = editTags;

            const response = await updateContent(editingVideo.contentId, payload);
            if (response.data) {
                setVideos(videos.map(v => v.contentId === response.data.contentId ? response.data : v));
                setEditingVideo(null);
                toast.success("Video details updated successfully.");
            }
        } catch (err) {
            console.error("Error updating video:", err.response?.data || err.message);
            toast.error("Failed to update video.");
        }
    };

    const statusBadgeClass = {
        PENDING: "bg-yellow-400 text-yellow-900 border-yellow-600",
        DENIED: "bg-red-400 text-red-900 border-red-600",
    };

    if (loading) return (
        <div className="flex items-center justify-center py-10 gap-3">
            <Loader size="md" />
            <Text as="p" className="text-muted-foreground">Loading your videos...</Text>
        </div>
    );
    if (videos.length === 0) return (
        <div className="py-10 text-center">
            <Text as="p" className="text-muted-foreground">No videos uploaded yet.</Text>
        </div>
    );

    return (
        <div className="w-full animate-fade-in pb-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 w-full">
                {videos.map(video => (
                    <div
                        key={video.contentId}
                        className="relative group bg-card rounded border-2 border-black overflow-hidden aspect-9/16 flex flex-col shadow-shadow cursor-pointer hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
                        onMouseEnter={e => { const vid = e.currentTarget.querySelector("video"); if (vid) vid.play().catch(() => {}); }}
                        onMouseLeave={e => { const vid = e.currentTarget.querySelector("video"); if (vid) { vid.pause(); vid.currentTime = 0; } }}
                        onClick={() => setViewingVideo(video)}
                    >
                        {/* status badge */}
                        <div className="absolute top-2 left-2 z-20">
                            <Badge
                                size="sm"
                                className={statusBadgeClass[video.status] || "bg-green-400 text-green-900 border-green-600"}
                            >
                                {video.status === "PENDING" ? "Pending" : video.status === "DENIED" ? "Rejected" : "Approved"}
                            </Badge>
                        </div>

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
                                {video.status === "PENDING" && (
                                    <button
                                        onClick={async e => {
                                            e.stopPropagation();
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
                                        className="bg-background/80 hover:bg-primary text-foreground hover:text-primary-foreground p-2 rounded-full border-2 border-black backdrop-blur-sm transition-colors"
                                        title="Edit Video"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                )}
                                <button
                                    onClick={e => { e.stopPropagation(); setDeletingVideoId(video.contentId); }}
                                    className="bg-background/80 hover:bg-destructive text-foreground hover:text-destructive-foreground p-2 rounded-full border-2 border-black backdrop-blur-sm transition-colors"
                                    title="Delete Video"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            {/* play icon */}
                            <div className="flex-1 flex items-center justify-center">
                                <div className="bg-background/70 border-2 border-black rounded-full p-4 backdrop-blur-sm">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-foreground ml-1">
                                        <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                                    </svg>
                                </div>
                            </div>

                            {/* title + tags */}
                            <div className="flex flex-col gap-1 p-4 bg-linear-to-t from-black via-black/70 to-transparent">
                                <span className="text-white font-semibold truncate">{video.contentName}</span>
                                <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto pr-1">
                                    {video.tags?.map((tag, idx) => (
                                        <Badge key={idx} size="sm" variant="outline" className="border-white/50 text-white text-xs backdrop-blur-sm">
                                            #{tag.tagName || tag}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* rejection reason — always visible, above hover overlay */}
                        {video.status === "DENIED" && video.rejectionReason && (
                            <div className="absolute bottom-0 left-0 right-0 z-30 bg-red-900/90 border-t-2 border-red-600 px-3 py-2 pointer-events-none">
                                <Text as="p" className="text-xs text-red-200 font-semibold leading-tight line-clamp-2">
                                    Reason: {video.rejectionReason}
                                </Text>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* View modal */}
            {viewingVideo && (
                <div className="fixed inset-0 bg-black/95 flex flex-col items-center justify-center z-50 p-4 animate-fade-in">
                    <div className="relative w-full max-w-sm aspect-9/16 bg-black rounded border-2 border-black overflow-hidden shadow-shadow">
                        <button
                            onClick={() => setViewingVideo(null)}
                            className="absolute top-4 right-4 bg-background/80 hover:bg-background text-foreground p-2 rounded-full border-2 border-black transition cursor-pointer z-50"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        <video src={viewingVideo.url} controls autoPlay className="w-full h-full object-contain" />
                    </div>
                </div>
            )}

            {/* Edit modal */}
            {editingVideo && (
                <div className="fixed inset-0 bg-black/80 flex items-start sm:items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">
                    <div className="bg-card border-2 border-black rounded shadow-shadow p-6 max-w-md w-full max-h-[90vh] flex flex-col">
                        <div className="overflow-y-auto pr-1 flex-1">
                            <Text as="h4" className="mb-4">Edit Video</Text>

                            <div className="space-y-4 mb-4">
                                <div>
                                    <Label className="mb-2 block">Video Title</Label>
                                    <Input
                                        value={newTitle}
                                        onChange={e => setNewTitle(e.target.value)}
                                        placeholder="Enter video title"
                                    />
                                </div>

                                <div>
                                    <Label className="mb-2 block">Video Description</Label>
                                    <textarea
                                        value={newDescription}
                                        onChange={e => setNewDescription(e.target.value)}
                                        placeholder="Enter video description"
                                        rows={4}
                                        className="w-full border-2 border-black rounded px-4 py-2 bg-background text-foreground placeholder:text-muted-foreground focus:outline-none resize-none shadow-md focus:shadow-xs transition-shadow"
                                    />
                                </div>

                                <div>
                                    <Label className="mb-1 block">Tags</Label>
                                    <Text as="p" className="text-sm text-muted-foreground mb-3">
                                        Current attached tags are shown below. You can remove existing tags and add new ones.
                                    </Text>
                                    <div className="flex flex-wrap gap-2 mb-3 max-h-24 overflow-y-auto">
                                        {editTags.map(tag => (
                                            <Badge key={tag} variant="outline" size="sm" className="flex items-center gap-1.5">
                                                {tag}
                                                <button
                                                    type="button"
                                                    onClick={() => removeTag(tag)}
                                                    className="hover:text-destructive transition-colors cursor-pointer"
                                                    aria-label={`Remove tag ${tag}`}
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                            </Badge>
                                        ))}
                                        {editTags.length === 0 && (
                                            <Text as="p" className="text-xs text-muted-foreground">No tags currently attached.</Text>
                                        )}
                                    </div>
                                    <div className="relative">
                                        <Input
                                            value={tagInput}
                                            onChange={e => setTagInput(e.target.value)}
                                            onKeyDown={onTagKeyDown}
                                            onFocus={() => tagSuggestions.length > 0 && setShowDropdown(true)}
                                            onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
                                            placeholder="Search/add tag and press Enter"
                                        />
                                        {isLoadingTags && (
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                                <Loader size="sm" />
                                            </div>
                                        )}
                                        {showDropdown && tagSuggestions.length > 0 && (
                                            <div className="absolute z-10 w-full mt-1 bg-background border-2 border-black rounded shadow-shadow max-h-48 overflow-y-auto">
                                                {tagSuggestions.map((tag, index) => (
                                                    <div
                                                        key={tag.tagId || index}
                                                        onMouseDown={() => handleSelectTag(tag.tagName)}
                                                        className="px-4 py-2 hover:bg-muted cursor-pointer text-sm border-b border-border last:border-b-0 transition-colors"
                                                    >
                                                        {tag.tagName}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <Text as="p" className="text-xs text-muted-foreground mt-1">Press Enter or comma to add a tag.</Text>
                                </div>
                            </div>
                        </div>
                        <div className="border-t-2 border-black pt-4 flex gap-4">
                            <Button variant="secondary" className="flex-1 justify-center" onClick={() => setEditingVideo(null)}>Cancel</Button>
                            <Button className="flex-1 justify-center" onClick={handleUpdateVideo}>Save Changes</Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete confirm modal */}
            {deletingVideoId && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 animate-fade-in">
                    <div className="bg-card border-2 border-black rounded shadow-shadow p-6 max-w-sm w-full text-center">
                        <div className="w-12 h-12 rounded-full bg-destructive/20 border-2 border-destructive flex items-center justify-center mx-auto mb-4">
                            <Trash2 className="w-6 h-6 text-destructive" />
                        </div>
                        <Text as="h4" className="mb-2">Delete Video?</Text>
                        <Text as="p" className="text-muted-foreground mb-6 text-sm">
                            This action cannot be undone. The video will be permanently removed from the database and feeds.
                        </Text>
                        <div className="flex gap-4">
                            <Button variant="secondary" className="flex-1 justify-center" onClick={() => setDeletingVideoId(null)}>Cancel</Button>
                            <Button className="flex-1 justify-center bg-destructive hover:bg-destructive text-destructive-foreground border-destructive" onClick={handleDelete}>Yes, Delete</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
