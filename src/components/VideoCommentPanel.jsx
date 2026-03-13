import { useState, useEffect, useCallback } from 'react';
import { X, Send, Heart, Trash2, Flag, MoreVertical, Reply } from 'lucide-react';
import { auth } from '../config/firebase.js';
import { showToast } from './Toast';
import {
    getVideoComments,
    addVideoComment,
    likeVideoComment,
    deleteVideoComment,
    flagVideoComment
} from '../services/videoCommentService.js';
import { getUserProfile } from '../services/userService.js';

function FlagCommentModal({ commentInfo, onClose, onSubmit }) {
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            await onSubmit(reason.trim());
        } catch (err) {
            setError(err.message || 'Failed to flag comment.');
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-dark-hover border border-dark-border rounded-xl p-6 w-full max-w-md shadow-xl">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <Flag className="w-4 h-4 text-orange-400" />
                        <h2 className="text-white font-semibold text-sm">Flag comment for moderation</h2>
                    </div>
                    <button onClick={onClose} className="text-text-muted hover:text-white transition cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {commentInfo?.content ? (
                    <div className="mb-4 px-3 py-2 bg-dark-sidebar rounded-lg border-l-2 border-orange-400/40">
                        <p className="text-xs text-text-muted font-medium mb-0.5">{commentInfo.authorName}</p>
                        <p className="text-xs text-text-muted line-clamp-3">{commentInfo.content}</p>
                    </div>
                ) : null}

                <form onSubmit={handleSubmit}>
                    <label className="block text-xs text-text-muted mb-1.5">Reason <span className="text-text-muted/60">(optional)</span></label>
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Describe why this comment should be reviewed..."
                        rows={3}
                        autoFocus
                        className="w-full bg-dark-sidebar border border-dark-border rounded-lg px-3 py-2 text-white placeholder-text-muted text-sm focus:outline-none focus:border-orange-400/60 transition resize-none"
                    />
                    {error ? <p className="text-red-400 text-xs mt-2">{error}</p> : null}
                    <div className="flex justify-end gap-2 mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-1.5 rounded-lg bg-dark-sidebar text-text-muted hover:text-white text-sm transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-4 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
                        >
                            {submitting ? 'Submitting...' : 'Submit Flag'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function DeleteCommentModal({ commentInfo, onClose, onConfirm }) {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleConfirm = async () => {
        setSubmitting(true);
        setError('');
        try {
            await onConfirm();
        } catch (err) {
            setError(err.message || 'Failed to delete comment.');
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-dark-hover border border-dark-border rounded-xl p-6 w-full max-w-md shadow-xl">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-white font-semibold text-sm">Delete comment</h2>
                    <button onClick={onClose} className="text-text-muted hover:text-white transition cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {commentInfo?.content ? (
                    <div className="mb-4 px-3 py-2 bg-dark-sidebar rounded-lg border-l-2 border-red-400/40">
                        <p className="text-xs text-text-muted font-medium mb-0.5">{commentInfo.authorName}</p>
                        <p className="text-xs text-text-muted line-clamp-3">{commentInfo.content}</p>
                    </div>
                ) : null}

                <p className="text-sm text-text-secondary mb-4">This action cannot be undone.</p>
                {error ? <p className="text-red-400 text-xs mb-3">{error}</p> : null}

                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="px-4 py-1.5 rounded-lg bg-dark-sidebar text-text-muted hover:text-white text-sm transition cursor-pointer disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={submitting}
                        className="px-4 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
                    >
                        {submitting ? 'Deleting...' : 'Delete'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function VideoCommentPanel({ videoId, isOpen, onClose }) {
    // Core panel state
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [activeDropdown, setActiveDropdown] = useState(null); // For flag/delete menu
    const [replyingToCommentId, setReplyingToCommentId] = useState(null);
    const [flaggingComment, setFlaggingComment] = useState(null);
    const [deletingComment, setDeletingComment] = useState(null);
    const [currentUserProfile, setCurrentUserProfile] = useState(null);
    const currentUserId = auth.currentUser?.uid;

    // Stable avatar fallback used for both author and current-user images
    const getDicebearAvatar = (seed = 'User') =>
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(seed)}`;

    const handleAvatarError = (e) => {
        const img = e.currentTarget;
        if (img.dataset.fallbackApplied === 'true') return;
        img.dataset.fallbackApplied = 'true';
        img.src = getDicebearAvatar(img.dataset.seed || 'User');
    };

    //basically, it tells React to memorise this function and only change if videoId changes.
    const loadComments = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await getVideoComments(videoId);
            setComments(data);
        } catch (error) {
            console.error("Failed to load comments:", error);
        } finally {
            setIsLoading(false);
        }
    }, [videoId]);

    // Fetch comments when the panel opens
    useEffect(() => {
        if (isOpen && videoId) {
            loadComments();
        }
    }, [isOpen, videoId, loadComments]);

    //fetch user profile when panel opens
    useEffect(() =>{
        const uid = currentUserId;
        if(!uid) return;

        let cancelled = false;
        (async ()=> {
            try{
                const profile = await getUserProfile(uid);
                if(!cancelled) setCurrentUserProfile(profile);
            }catch {
                if(!cancelled) setCurrentUserProfile(null);
            }
        })();

        return () => { cancelled = true; };
    }, [currentUserId]);

    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        try {
            // When replying, include parent metadata so backend can keep thread linkage.
            const targetComment = comments.find((c) => c.commentId === replyingToCommentId);
            const threadParentId = targetComment?.replyToCommentId || targetComment?.commentId || null;
            const addedComment = await addVideoComment(videoId, {
                content: newComment,
                replyToCommentId: threadParentId, //we keep everything linked to top level parent
                replyToUsername: targetComment?.authorName || null,
                replyToContent: targetComment?.content || null,
            });
            setComments(prev => [...prev, addedComment]);
            setNewComment("");
            setReplyingToCommentId(null);
        } catch (error) {
            console.error("Failed to post comment:", error);
            alert("Could not post comment. Please try again.");
        }
    };

    const handleLike = async (commentId, isCurrentlyLiked) => {
        const currentIndex = comments.findIndex((c) => c.commentId === commentId);
        if (currentIndex < 0) return;
        // Optimistic like toggle for responsive UI.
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

    const truncateText = (text, maxLength = 120) => {
        if (!text) return "";
        return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
    };

    const scrollCommentIntoView = (commentId) => {
        if (!commentId) return;
        const target = document.querySelector(`[data-comment-id="${commentId}"]`);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    };

    const handleToggleReply = (commentId) => {
        setReplyingToCommentId((prev) => {
            const nextId = prev === commentId ? null : commentId;
            if (nextId) {
                requestAnimationFrame(() => scrollCommentIntoView(nextId));
            }
            return nextId;
        });
    };

    const handleDelete = (commentId) => {
        const target = comments.find((c) => c.commentId === commentId);
        if (!target) return;
        setDeletingComment({
            commentId: target.commentId,
            authorName: target.authorName || 'Unknown',
            content: target.content || '',
        });
        setActiveDropdown(null);
    };

    const handleConfirmDelete = async () => {
        if (!deletingComment?.commentId) return;
        try {
            await deleteVideoComment(videoId, deletingComment.commentId);
            setComments(prev => prev.filter(c => c.commentId !== deletingComment.commentId));
            setDeletingComment(null);
            setActiveDropdown(null);
            showToast("Comment deleted successfully.", "success");
        } catch (error) {
            throw new Error(error.message || "Failed to delete comment.");
        }
    };

    const handleFlag = (commentId) => {
        const target = comments.find((c) => c.commentId === commentId);
        if (!target) return;
        setFlaggingComment({
            commentId: target.commentId,
            authorName: target.authorName || 'Unknown',
            content: target.content || '',
        });
        setActiveDropdown(null);
    };

    const handleSubmitFlag = async (reason) => {
        if (!flaggingComment?.commentId) return;
        try {
            await flagVideoComment(videoId, flaggingComment.commentId, reason);
            setFlaggingComment(null);
            showToast("Comment reported to moderators.", "success");
        } catch (error) {
            throw new Error(error.message || "Failed to flag comment.");
        }
    };

    // If the panel is closed, render nothing
    if (!isOpen) return null;

    // Split list into top-level comments and replies for nested rendering.
    const topLevelComments = comments.filter((comment) => !comment.replyToCommentId);
    const repliesMap = {};
    comments.forEach((comment) => {
        if (!comment.replyToCommentId) return;
        if (!repliesMap[comment.replyToCommentId]) repliesMap[comment.replyToCommentId] = [];
        repliesMap[comment.replyToCommentId].push(comment);
    });

    // Selected parent comment for inline reply composer.
    const replyTarget = comments.find((c) => c.commentId === replyingToCommentId);

    return (
        <>
        <div className="flex flex-col h-full w-full max-w-100 shrink-0 z-10 bg-dark-sidebar border-l border-dark-border shadow-2xl animate-slide-in-right">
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
                    topLevelComments.map((comment) => (
                        <div key={comment.commentId} className="space-y-3">
                            <div
                                data-comment-id={comment.commentId}
                                className={`flex gap-3 group rounded-lg px-2 py-1 transition-colors ${
                                    replyingToCommentId === comment.commentId
                                        ? 'bg-dark-hover/70 border border-cyan-accent/40'
                                        : 'border border-transparent'
                                }`}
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

                                    <div className="absolute right-0 top-0 flex items-center gap-2">
                                        <button
                                            onClick={() => handleLike(comment.commentId, comment.isLiked)}
                                            className="flex items-center gap-1 text-text-muted hover:text-cyan-accent transition-colors"
                                        >
                                            <Heart className={`w-4 h-4 ${comment.isLiked ? 'fill-cyan-accent text-cyan-accent' : ''}`} />
                                            <span className="text-xs">{comment.likeCount || 0}</span>
                                        </button>
                                        <div className="relative">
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

                                    <div className="mt-2 flex items-center gap-3">
                                        <button
                                            onClick={() => handleToggleReply(comment.commentId)}
                                            className={`flex items-center gap-1 text-xs transition-colors ${
                                                replyingToCommentId === comment.commentId
                                                    ? 'text-cyan-accent'
                                                    : 'text-text-muted hover:text-cyan-accent'
                                            }`}
                                        >
                                            <Reply className="w-3.5 h-3.5" />
                                            <span>{replyingToCommentId === comment.commentId ? 'Cancel' : 'Reply'}</span>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Nested replies for this top-level comment */}
                            {(repliesMap[comment.commentId] || []).map((reply) => (
                                <div
                                    key={reply.commentId}
                                    data-comment-id={reply.commentId}
                                    className={`ml-11 pl-3 border-l border-dark-border flex gap-3 group rounded-lg px-2 py-1 transition-colors ${
                                        replyingToCommentId === reply.commentId
                                            ? 'bg-dark-hover/70 border border-cyan-accent/40'
                                            : 'border border-transparent'
                                    }`}
                                    onMouseLeave={() => setActiveDropdown(null)}
                                >
                                    <img
                                        src={reply.authorAvatarUrl || getDicebearAvatar(reply.authorName)}
                                        alt={reply.authorName}
                                        data-seed={reply.authorName || 'User'}
                                        onError={handleAvatarError}
                                        referrerPolicy="no-referrer"
                                        className="w-7 h-7 rounded-full object-cover shrink-0"
                                    />

                                    <div className="flex-1 relative pr-16 pb-2">
                                        <div className="flex items-baseline gap-2">
                                            <span className="font-semibold text-xs text-white">{reply.authorName}</span>
                                            <span className="text-xs text-text-muted">
                                                {new Date(reply.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>
                                        {reply.replyToUsername ? (
                                            <p className="text-[11px] text-cyan-accent/80 mt-1">Replying to @{reply.replyToUsername}</p>
                                        ) : null}
                                        {reply.replyToContent ? (
                                            <p className="text-[11px] text-text-muted italic mt-0.5 wrap-break-word">
                                                "{truncateText(reply.replyToContent, 80)}"
                                            </p>
                                        ) : null}
                                        <p className="text-xs text-text-secondary mt-1 wrap-break-word">{reply.content}</p>

                                        <div className="absolute right-0 top-0 flex items-center gap-2">
                                            <button
                                                onClick={() => handleLike(reply.commentId, reply.isLiked)}
                                                className="flex items-center gap-1 text-text-muted hover:text-cyan-accent transition-colors"
                                            >
                                                <Heart className={`w-3.5 h-3.5 ${reply.isLiked ? 'fill-cyan-accent text-cyan-accent' : ''}`} />
                                                <span className="text-xs">{reply.likeCount || 0}</span>
                                            </button>
                                            <div className="relative">
                                                <button
                                                    onClick={() => setActiveDropdown(activeDropdown === reply.commentId ? null : reply.commentId)}
                                                    className="p-1 text-text-muted hover:text-white transition-colors"
                                                >
                                                    <MoreVertical className="w-3.5 h-3.5" />
                                                </button>
                                                {activeDropdown === reply.commentId && (
                                                    <div className="absolute right-0 top-6 bg-dark-card border border-dark-border rounded-lg shadow-xl py-1 z-10 flex flex-col w-32">
                                                        {currentUserId === reply.authorId ? (
                                                            <button onClick={() => handleDelete(reply.commentId)} className="flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-dark-hover text-left">
                                                                <Trash2 className="w-3 h-3" /> Delete
                                                            </button>
                                                        ) : null}
                                                        <button onClick={() => handleFlag(reply.commentId)} className="flex items-center gap-2 px-3 py-2 text-xs text-orange-400 hover:bg-dark-hover text-left">
                                                            <Flag className="w-3 h-3" /> Report
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="mt-2 flex items-center gap-3">
                                            <button
                                                onClick={() => handleToggleReply(reply.commentId)}
                                                className={`flex items-center gap-1 text-xs transition-colors ${
                                                    replyingToCommentId === reply.commentId
                                                        ? 'text-cyan-accent'
                                                        : 'text-text-muted hover:text-cyan-accent'
                                                }`}
                                            >
                                                <Reply className="w-3 h-3" />
                                                <span>{replyingToCommentId === reply.commentId ? 'Cancel' : 'Reply'}</span>
                                            </button>
                                        </div>
                                        </div>
                                    </div>
                            ))}
                        </div>
                    ))
                )}
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-dark-border bg-dark-sidebar">
                {/* Active reply context above composer */}
                {replyTarget ? (
                    <div className="mb-3 px-3 py-2 rounded-lg bg-dark-hover border border-dark-border">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-cyan-accent">Replying to @{replyTarget.authorName}</p>
                            <button
                                type="button"
                                onClick={() => setReplyingToCommentId(null)}
                                className="text-xs text-text-muted hover:text-white transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                        <p className="text-xs text-text-muted mt-1 wrap-break-word">
                            "{truncateText(replyTarget.content, 180)}"
                        </p>
                    </div>
                ) : null}
                <form onSubmit={handleAddComment} className="flex items-end gap-2">
                    <img
                        src={currentUserProfile?.profilePictureUrl || auth.currentUser?.photoURL || getDicebearAvatar(currentUserProfile?.name || 'User')}
                        alt="You"
                        data-seed={currentUserProfile?.name || auth.currentUser?.displayName || 'User'}
                        onError={handleAvatarError}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover shrink-0 mb-1"
                    />
                    <div className="flex-1 relative">
                        <textarea
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder={replyTarget ? `Reply to ${replyTarget.authorName}...` : "Add a comment..."}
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
        {flaggingComment ? (
            <FlagCommentModal
                commentInfo={flaggingComment}
                onClose={() => setFlaggingComment(null)}
                onSubmit={handleSubmitFlag}
            />
        ) : null}
        {deletingComment ? (
            <DeleteCommentModal
                commentInfo={deletingComment}
                onClose={() => setDeletingComment(null)}
                onConfirm={handleConfirmDelete}
            />
        ) : null}
        </>
    );
}
