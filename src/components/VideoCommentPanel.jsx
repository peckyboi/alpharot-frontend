import { useState, useEffect, useRef } from 'react';
import { X, Send, Heart, Trash2, Flag, MoreVertical } from 'lucide-react';
import { auth } from '../config/firebase.js';
import {
    getVideoComments,
    addVideoComment,
    likeVideoComment,
    deleteVideoComment,
    flagVideoComment
} from '../services/videoCommentService.js';

export default function VideoCommentPanel({ videoId, isOpen, onClose }) {
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [activeDropdown, setActiveDropdown] = useState(null); // For flag/delete menu
    const commentsEndRef = useRef(null);

    const currentUserId = auth.currentUser?.uid;

    const getDicebearAvatar = (seed = 'User') =>
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(seed)}`;

    const handleAvatarError = (e) => {
        const img = e.currentTarget;
        if (img.dataset.fallbackApplied === 'true') return;
        img.dataset.fallbackApplied = 'true';
        img.src = getDicebearAvatar(img.dataset.seed || 'User');
    };

    // Fetch comments when the panel opens
    useEffect(() => {
        if (isOpen && videoId) {
            loadComments();
        }
    }, [isOpen, videoId]);

    // Auto-scroll to bottom when a new comment is added
    useEffect(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [comments]);

    const loadComments = async () => {
        setIsLoading(true);
        try {
            const data = await getVideoComments(videoId);
            setComments(data);
        } catch (error) {
            console.error("Failed to load comments:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        try {
            const addedComment = await addVideoComment(videoId, { content: newComment });
            setComments(prev => [...prev, addedComment]);
            setNewComment("");
        } catch (error) {
            console.error("Failed to post comment:", error);
            alert("Could not post comment. Please try again.");
        }
    };

    const handleLike = async (commentId, currentIndex, isCurrentlyLiked) => {
        // Optimistic UI update: instantly toggle the heart
        const updatedComments = [...comments];
        updatedComments[currentIndex].isLiked = !isCurrentlyLiked;
        updatedComments[currentIndex].likeCount += isCurrentlyLiked ? -1 : 1;
        setComments(updatedComments);

        try {
            await likeVideoComment(videoId, commentId);
        } catch (error) {
            console.error("Failed to toggle comment like:", error);
            // Revert on failure
            updatedComments[currentIndex].isLiked = isCurrentlyLiked;
            updatedComments[currentIndex].likeCount += isCurrentlyLiked ? 1 : -1;
            setComments([...updatedComments]);
        }
    };

    const handleDelete = async (commentId) => {
        if (!window.confirm("Delete this comment?")) return;
        try {
            await deleteVideoComment(videoId, commentId);
            setComments(prev => prev.filter(c => c.commentId !== commentId));
            setActiveDropdown(null);
        } catch (error) {
            console.error("Failed to delete comment:", error);
        }
    };

    const handleFlag = async (commentId) => {
        const reason = window.prompt("Why are you reporting this comment?");
        if (!reason) return;

        try {
            await flagVideoComment(videoId, commentId, reason);
            alert("Comment reported to moderators.");
            setActiveDropdown(null);
        } catch (error) {
            alert(error.message || "Failed to flag comment.");
        }
    };

    // If the panel is closed, render nothing
    if (!isOpen) return null;

    return (
        <div className="flex flex-col h-full w-full max-w-[400px] shrink-0 z-10 bg-dark-sidebar border-l border-dark-border shadow-2xl animate-slide-in-right">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-dark-border">
                <h2 className="text-lg font-bold text-white">Comments <span className="text-text-muted text-sm font-normal">({comments.length})</span></h2>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-dark-hover text-text-muted hover:text-white transition-colors">
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Comments List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar">
                {isLoading ? (
                    <div className="text-center text-text-muted mt-4">Loading comments...</div>
                ) : comments.length === 0 ? (
                    <div className="text-center text-text-muted mt-4">Be the first to comment!</div>
                ) : (
                    comments.map((comment, index) => (
                        <div
                            key={comment.commentId}
                            className="flex gap-3 group"
                            onMouseLeave={() => setActiveDropdown(null)}
                        >
                            {/* Avatar */}
                            <img
                                src={comment.authorAvatarUrl || getDicebearAvatar(comment.authorName)}
                                alt={comment.authorName}
                                data-seed={comment.authorName || 'User'}
                                onError={handleAvatarError}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-full object-cover shrink-0"
                            />

                            {/* Content */}
                            <div className="flex-1 relative pr-16 pb-2">
                                <div className="flex items-baseline gap-2">
                                    <span className="font-bold text-sm text-white">{comment.authorName}</span>
                                    <span className="text-xs text-text-muted">
                                        {new Date(comment.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                                <p className="text-sm text-text-secondary mt-1 wrap-break-word">{comment.content}</p>

                                {/* Like button aligned near the content area on the right */}
                                <button
                                    onClick={() => handleLike(comment.commentId, index, comment.isLiked)}
                                    className="absolute right-0 top-7 flex items-center gap-1 text-text-muted hover:text-cyan-accent transition-colors"
                                >
                                    <Heart className={`w-4 h-4 ${comment.isLiked ? 'fill-cyan-accent text-cyan-accent' : ''}`} />
                                    <span className="text-xs">{comment.likeCount || 0}</span>
                                </button>

                                {/* 3-dot menu button anchored to top-right corner */}
                                <div className="absolute right-0 top-0">
                                    <button
                                        onClick={() => setActiveDropdown(activeDropdown === comment.commentId ? null : comment.commentId)}
                                        className="p-1 text-text-muted hover:text-white transition-colors"
                                    >
                                        <MoreVertical className="w-4 h-4" />
                                    </button>

                                    {activeDropdown === comment.commentId && (
                                        <div className="absolute right-0 top-6 bg-dark-card border border-dark-border rounded-lg shadow-xl py-1 z-10 flex flex-col w-32">
                                            {currentUserId === comment.authorId ? (
                                                <button onClick={() => handleDelete(comment.commentId)} className="flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-dark-hover text-left">
                                                    <Trash2 className="w-3 h-3" /> Delete
                                                </button>
                                            ) : null}
                                            <button onClick={() => handleFlag(comment.commentId)} className="flex items-center gap-2 px-3 py-2 text-xs text-orange-400 hover:bg-dark-hover text-left">
                                                <Flag className="w-3 h-3" /> Report
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
                <div ref={commentsEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-dark-border bg-dark-sidebar">
                <form onSubmit={handleAddComment} className="flex items-end gap-2">
                    <img
                        src={auth.currentUser?.photoURL || getDicebearAvatar(auth.currentUser?.displayName || 'User')}
                        alt="You"
                        data-seed={auth.currentUser?.displayName || 'User'}
                        onError={handleAvatarError}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover shrink-0 mb-1"
                    />
                    <div className="flex-1 relative">
                        <textarea
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Add a comment..."
                            className="w-full bg-dark-hover border border-dark-border rounded-xl px-4 py-3 text-sm text-white placeholder-text-muted focus:outline-none focus:border-cyan-accent resize-none pr-10"
                            rows="1"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleAddComment(e);
                                }
                            }}
                        />
                        <button
                            type="submit"
                            disabled={!newComment.trim()}
                            className="absolute right-2 bottom-2 p-1.5 text-cyan-accent disabled:text-text-muted hover:bg-dark-sidebar rounded-full transition-colors"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
