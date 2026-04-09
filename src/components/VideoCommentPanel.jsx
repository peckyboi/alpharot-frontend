import { useState, useEffect, useCallback } from 'react';
import { X, Send, Heart, Trash2, Flag, MoreVertical, Reply } from 'lucide-react';
import { auth } from '../config/firebase.js';
import { toast } from 'sonner';
import {
    getVideoComments,
    addVideoComment,
    likeVideoComment,
    deleteVideoComment,
    flagVideoComment
} from '../services/videoCommentService.js';
import { getUserProfile } from '../services/userService.js';
import { Button } from '@/components/retroui/Button';
import { Text } from '@/components/retroui/Text';
import { Dialog } from '@/components/retroui/Dialog';

function FlagCommentModal({ commentInfo, open, onClose, onSubmit }) {
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            await onSubmit(reason.trim());
            setReason('');
        } catch (err) {
            setError(err.message || 'Failed to flag comment.');
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <Dialog.Content size="sm">
                <Dialog.Header>
                    <div className="flex items-center gap-2">
                        <Flag className="w-4 h-4" />
                        <Text as="h6">Flag comment for moderation</Text>
                    </div>
                </Dialog.Header>

                <div className="p-4">
                    {commentInfo?.content && (
                        <div className="mb-4 px-3 py-2 bg-muted border-l-4 border-primary">
                            <Text as="p" className="text-xs font-semibold text-muted-foreground mb-0.5">
                                {commentInfo.authorName}
                            </Text>
                            <Text as="p" className="text-xs text-muted-foreground line-clamp-3">
                                {commentInfo.content}
                            </Text>
                        </div>
                    )}
                    <form onSubmit={handleSubmit}>
                        <label className="block text-xs font-medium mb-1.5">
                            Reason <span className="text-muted-foreground">(optional)</span>
                        </label>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Describe why this comment should be reviewed..."
                            rows={3}
                            autoFocus
                            className="w-full bg-background border-2 border-border px-3 py-2 text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:border-primary transition resize-none"
                        />
                        {error && <Text as="p" className="text-destructive text-xs mt-2">{error}</Text>}
                    </form>
                </div>

                <Dialog.Footer>
                    <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
                    <Button type="submit" size="sm" disabled={submitting} onClick={handleSubmit}>
                        {submitting ? 'Submitting...' : 'Submit Flag'}
                    </Button>
                </Dialog.Footer>
            </Dialog.Content>
        </Dialog>
    );
}

function DeleteCommentModal({ commentInfo, open, onClose, onConfirm }) {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (open) {
            setSubmitting(false);
            setError('');
        }
    }, [open, commentInfo?.commentId]);

    const handleConfirm = async () => {
        setSubmitting(true);
        setError('');
        try {
            await onConfirm();
        } catch (err) {
            setError(err.message || 'Failed to delete comment.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <Dialog.Content size="sm">
                <Dialog.Header>
                    <div className="flex items-center gap-2">
                        <Trash2 className="w-4 h-4" />
                        <Text as="h6">Delete comment</Text>
                    </div>
                </Dialog.Header>

                <div className="p-4">
                    {commentInfo?.content && (
                        <div className="mb-4 px-3 py-2 bg-muted border-l-4 border-destructive">
                            <Text as="p" className="text-xs font-semibold text-muted-foreground mb-0.5">
                                {commentInfo.authorName}
                            </Text>
                            <Text as="p" className="text-xs text-muted-foreground line-clamp-3">
                                {commentInfo.content}
                            </Text>
                        </div>
                    )}
                    <Text as="p" className="text-sm text-muted-foreground">This action cannot be undone.</Text>
                    {error && <Text as="p" className="text-destructive text-xs mt-2">{error}</Text>}
                </div>

                <Dialog.Footer>
                    <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={submitting}>Cancel</Button>
                    <Button
                        type="button"
                        size="sm"
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90 border-destructive"
                        onClick={handleConfirm}
                        disabled={submitting}
                    >
                        {submitting ? 'Deleting...' : 'Delete'}
                    </Button>
                </Dialog.Footer>
            </Dialog.Content>
        </Dialog>
    );
}

export default function VideoCommentPanel({ videoId, isOpen, onClose }) {
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [activeDropdown, setActiveDropdown] = useState(null);
    const [replyingToCommentId, setReplyingToCommentId] = useState(null);
    const [flaggingComment, setFlaggingComment] = useState(null);
    const [deletingComment, setDeletingComment] = useState(null);
    const [currentUserProfile, setCurrentUserProfile] = useState(null);
    const currentUserId = auth.currentUser?.uid;

    const getDicebearAvatar = (seed = 'User') =>
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(seed)}`;

    const handleAvatarError = (e) => {
        const img = e.currentTarget;
        if (img.dataset.fallbackApplied === 'true') return;
        img.dataset.fallbackApplied = 'true';
        img.src = getDicebearAvatar(img.dataset.seed || 'User');
    };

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

    useEffect(() => {
        if (isOpen && videoId) loadComments();
    }, [isOpen, videoId, loadComments]);

    useEffect(() => {
        const uid = currentUserId;
        if (!uid) return;
        let cancelled = false;
        (async () => {
            try {
                const profile = await getUserProfile(uid);
                if (!cancelled) setCurrentUserProfile(profile);
            } catch {
                if (!cancelled) setCurrentUserProfile(null);
            }
        })();
        return () => { cancelled = true; };
    }, [currentUserId]);

    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        if (!currentUserId) {
            toast.error("You must be logged in to comment");
            return;
        }
        try {
            const targetComment = comments.find((c) => c.commentId === replyingToCommentId);
            const threadParentId = targetComment?.replyToCommentId || targetComment?.commentId || null;
            const addedComment = await addVideoComment(videoId, {
                content: newComment,
                replyToCommentId: threadParentId,
                replyToUsername: targetComment?.authorName || null,
                replyToContent: targetComment?.content || null,
            });
            setComments(prev => [...prev, addedComment]);
            setNewComment("");
            setReplyingToCommentId(null);
        } catch (error) {
            console.error("Failed to post comment:", error);
            const message = error?.message?.includes("Not authorized")
                ? "You must be logged in to comment"
                : (error?.message || "Could not post comment. Please try again.");
            toast.error(message);
        }
    };

    const handleLike = async (commentId, isCurrentlyLiked) => {
        const currentIndex = comments.findIndex((c) => c.commentId === commentId);
        if (currentIndex < 0) return;
        const updatedComments = [...comments];
        updatedComments[currentIndex].isLiked = !isCurrentlyLiked;
        updatedComments[currentIndex].likeCount += isCurrentlyLiked ? -1 : 1;
        setComments(updatedComments);
        try {
            await likeVideoComment(videoId, commentId);
        } catch (error) {
            console.error("Failed to toggle comment like:", error);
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
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const handleToggleReply = (commentId) => {
        setReplyingToCommentId((prev) => {
            const nextId = prev === commentId ? null : commentId;
            if (nextId) requestAnimationFrame(() => scrollCommentIntoView(nextId));
            return nextId;
        });
    };

    const handleDelete = (commentId) => {
        const target = comments.find((c) => c.commentId === commentId);
        if (!target) return;
        setDeletingComment({ commentId: target.commentId, authorName: target.authorName || 'Unknown', content: target.content || '' });
        setActiveDropdown(null);
    };

    const handleConfirmDelete = async () => {
        if (!deletingComment?.commentId) return;
        try {
            await deleteVideoComment(videoId, deletingComment.commentId);
            setComments(prev => prev.filter(c => c.commentId !== deletingComment.commentId));
            setDeletingComment(null);
            setActiveDropdown(null);
            toast.success("Comment deleted successfully.");
        } catch (error) {
            throw new Error(error.message || "Failed to delete comment.");
        }
    };

    const handleFlag = (commentId) => {
        const target = comments.find((c) => c.commentId === commentId);
        if (!target) return;
        setFlaggingComment({ commentId: target.commentId, authorName: target.authorName || 'Unknown', content: target.content || '' });
        setActiveDropdown(null);
    };

    const handleSubmitFlag = async (reason) => {
        if (!flaggingComment?.commentId) return;
        try {
            await flagVideoComment(videoId, flaggingComment.commentId, reason);
            setFlaggingComment(null);
            toast.success("Comment reported to moderators.");
        } catch (error) {
            throw new Error(error.message || "Failed to flag comment.");
        }
    };

    if (!isOpen) return null;

    const topLevelComments = comments.filter((comment) => !comment.replyToCommentId);
    const repliesMap = {};
    comments.forEach((comment) => {
        if (!comment.replyToCommentId) return;
        if (!repliesMap[comment.replyToCommentId]) repliesMap[comment.replyToCommentId] = [];
        repliesMap[comment.replyToCommentId].push(comment);
    });

    const replyTarget = comments.find((c) => c.commentId === replyingToCommentId);

    return (
        <>
        <div className="flex flex-col h-full w-full max-w-100 shrink-0 z-10 bg-card border-l-2 border-border shadow-md animate-slide-in-right">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b-2 border-border">
                <Text as="h5">
                    Comments{' '}
                    <span className="text-muted-foreground text-sm font-normal">({comments.length})</span>
                </Text>
                <Button variant="ghost" size="icon" onClick={onClose}>
                    <X className="w-5 h-5" />
                </Button>
            </div>

            {/* Comments List */}
            <div className="comments-scroll flex-1 overflow-y-auto p-4 space-y-5">
                {isLoading ? (
                    <Text as="p" className="text-center text-muted-foreground mt-4">Loading comments...</Text>
                ) : comments.length === 0 ? (
                    <Text as="p" className="text-center text-muted-foreground mt-4">Be the first to comment!</Text>
                ) : (
                    topLevelComments.map((comment) => (
                        <div key={comment.commentId} className="space-y-3">
                            <div
                                data-comment-id={comment.commentId}
                                className={`flex gap-3 rounded-base px-2 py-1 transition-colors ${
                                    replyingToCommentId === comment.commentId
                                        ? 'bg-muted border-2 border-primary'
                                        : 'border-2 border-transparent'
                                }`}
                                onMouseLeave={() => setActiveDropdown(null)}
                            >
                                <img
                                    src={comment.authorAvatarUrl || getDicebearAvatar(comment.authorName)}
                                    alt={comment.authorName}
                                    data-seed={comment.authorName || 'User'}
                                    onError={handleAvatarError}
                                    referrerPolicy="no-referrer"
                                    className="w-8 h-8 rounded-full object-cover shrink-0 border-2 border-border"
                                />
                                <div className="flex-1 relative pr-16 pb-2">
                                    <div className="flex items-baseline gap-2">
                                        <Text as="p" className="font-bold text-sm">{comment.authorName}</Text>
                                        <Text as="p" className="text-xs text-muted-foreground">
                                            {new Date(comment.createdAt).toLocaleDateString()}
                                        </Text>
                                    </div>
                                    <Text as="p" className="text-sm mt-1 wrap-break-word">{comment.content}</Text>

                                    <div className="absolute right-0 top-0 flex items-center gap-2">
                                        <button
                                            onClick={() => handleLike(comment.commentId, comment.isLiked)}
                                            className="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors"
                                        >
                                            <Heart className={`w-4 h-4 ${comment.isLiked ? 'fill-primary text-primary' : ''}`} />
                                            <span className="text-xs">{comment.likeCount || 0}</span>
                                        </button>
                                        <div className="relative">
                                            <Button variant="ghost" size="icon" className="w-7 h-7"
                                                onClick={() => setActiveDropdown(activeDropdown === comment.commentId ? null : comment.commentId)}>
                                                <MoreVertical className="w-4 h-4" />
                                            </Button>
                                            {activeDropdown === comment.commentId && (
                                                <div className="absolute right-0 top-8 bg-card border-2 border-border shadow-md py-1 z-10 flex flex-col w-32">
                                                    {currentUserId === comment.authorId && (
                                                        <button onClick={() => handleDelete(comment.commentId)}
                                                            className="flex items-center gap-2 px-3 py-2 text-xs text-destructive hover:bg-muted text-left">
                                                            <Trash2 className="w-3 h-3" /> Delete
                                                        </button>
                                                    )}
                                                    <button onClick={() => handleFlag(comment.commentId)}
                                                        className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted text-left">
                                                        <Flag className="w-3 h-3" /> Report
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-2">
                                        <button onClick={() => handleToggleReply(comment.commentId)}
                                            className={`flex items-center gap-1 text-xs transition-colors ${
                                                replyingToCommentId === comment.commentId
                                                    ? 'text-primary' : 'text-muted-foreground hover:text-primary'
                                            }`}>
                                            <Reply className="w-3.5 h-3.5" />
                                            <span>{replyingToCommentId === comment.commentId ? 'Cancel' : 'Reply'}</span>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Nested replies */}
                            {(repliesMap[comment.commentId] || []).map((reply) => (
                                <div
                                    key={reply.commentId}
                                    data-comment-id={reply.commentId}
                                    className={`ml-11 pl-3 border-l-2 border-border flex gap-3 rounded-base px-2 py-1 transition-colors ${
                                        replyingToCommentId === reply.commentId ? 'bg-muted border-2 border-primary' : ''
                                    }`}
                                    onMouseLeave={() => setActiveDropdown(null)}
                                >
                                    <img
                                        src={reply.authorAvatarUrl || getDicebearAvatar(reply.authorName)}
                                        alt={reply.authorName}
                                        data-seed={reply.authorName || 'User'}
                                        onError={handleAvatarError}
                                        referrerPolicy="no-referrer"
                                        className="w-7 h-7 rounded-full object-cover shrink-0 border-2 border-border"
                                    />
                                    <div className="flex-1 relative pr-16 pb-2">
                                        <div className="flex items-baseline gap-2">
                                            <Text as="p" className="font-semibold text-xs">{reply.authorName}</Text>
                                            <Text as="p" className="text-xs text-muted-foreground">
                                                {new Date(reply.createdAt).toLocaleDateString()}
                                            </Text>
                                        </div>
                                        {reply.replyToUsername && (
                                            <Text as="p" className="text-[11px] text-primary mt-1">
                                                Replying to @{reply.replyToUsername}
                                            </Text>
                                        )}
                                        {reply.replyToContent && (
                                            <Text as="p" className="text-[11px] text-muted-foreground italic mt-0.5 wrap-break-word">
                                                "{truncateText(reply.replyToContent, 80)}"
                                            </Text>
                                        )}
                                        <Text as="p" className="text-xs mt-1 wrap-break-word">{reply.content}</Text>

                                        <div className="absolute right-0 top-0 flex items-center gap-2">
                                            <button
                                                onClick={() => handleLike(reply.commentId, reply.isLiked)}
                                                className="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors"
                                            >
                                                <Heart className={`w-3.5 h-3.5 ${reply.isLiked ? 'fill-primary text-primary' : ''}`} />
                                                <span className="text-xs">{reply.likeCount || 0}</span>
                                            </button>
                                            <div className="relative">
                                                <Button variant="ghost" size="icon" className="w-7 h-7"
                                                    onClick={() => setActiveDropdown(activeDropdown === reply.commentId ? null : reply.commentId)}>
                                                    <MoreVertical className="w-3.5 h-3.5" />
                                                </Button>
                                                {activeDropdown === reply.commentId && (
                                                    <div className="absolute right-0 top-8 bg-card border-2 border-border shadow-md py-1 z-10 flex flex-col w-32">
                                                        {currentUserId === reply.authorId && (
                                                            <button onClick={() => handleDelete(reply.commentId)}
                                                                className="flex items-center gap-2 px-3 py-2 text-xs text-destructive hover:bg-muted text-left">
                                                                <Trash2 className="w-3 h-3" /> Delete
                                                            </button>
                                                        )}
                                                        <button onClick={() => handleFlag(reply.commentId)}
                                                            className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted text-left">
                                                            <Flag className="w-3 h-3" /> Report
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="mt-2">
                                            <button onClick={() => handleToggleReply(reply.commentId)}
                                                className={`flex items-center gap-1 text-xs transition-colors ${
                                                    replyingToCommentId === reply.commentId
                                                        ? 'text-primary' : 'text-muted-foreground hover:text-primary'
                                                }`}>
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
            <div className="p-4 border-t-2 border-border bg-card">
                {replyTarget && (
                    <div className="mb-3 px-3 py-2 bg-muted border-2 border-border">
                        <div className="flex items-center justify-between gap-2">
                            <Text as="p" className="text-xs text-primary">Replying to @{replyTarget.authorName}</Text>
                            <button type="button" onClick={() => setReplyingToCommentId(null)}
                                className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                                Cancel
                            </button>
                        </div>
                        <Text as="p" className="text-xs text-muted-foreground mt-1 wrap-break-word">
                            "{truncateText(replyTarget.content, 180)}"
                        </Text>
                    </div>
                )}
                <form onSubmit={handleAddComment} className="flex items-center gap-2">
                    <img
                        src={currentUserProfile?.profilePictureUrl || auth.currentUser?.photoURL || getDicebearAvatar(currentUserProfile?.name || 'User')}
                        alt="You"
                        data-seed={currentUserProfile?.name || auth.currentUser?.displayName || 'User'}
                        onError={handleAvatarError}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover shrink-0 border-2 border-border"
                    />
                    <div className="flex-1 relative">
                        <textarea
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder={replyTarget ? `Reply to ${replyTarget.authorName}...` : "Add a comment..."}
                            className="w-full bg-background border-2 border-border px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-none pr-10 transition"
                            rows="1"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleAddComment(e);
                                }
                            }}
                        />
                        <Button type="submit" variant="ghost" size="icon" disabled={!newComment.trim()}
                            className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 text-primary disabled:text-muted-foreground">
                            <Send className="w-4 h-4" />
                        </Button>
                    </div>
                </form>
            </div>
            <style>{`
                .comments-scroll::-webkit-scrollbar {
                    width: 6px;
                }
                .comments-scroll::-webkit-scrollbar-track {
                    background: var(--muted);
                    border-left: 2px solid var(--border);
                }
                .comments-scroll::-webkit-scrollbar-thumb {
                    background: var(--primary);
                    border: 2px solid var(--border);
                }
                .comments-scroll::-webkit-scrollbar-thumb:hover {
                    background: var(--primary-hover);
                }
            `}</style>
        </div>

        <FlagCommentModal
            commentInfo={flaggingComment}
            open={!!flaggingComment}
            onClose={() => setFlaggingComment(null)}
            onSubmit={handleSubmitFlag}
        />
        <DeleteCommentModal
            commentInfo={deletingComment}
            open={!!deletingComment}
            onClose={() => setDeletingComment(null)}
            onConfirm={handleConfirmDelete}
        />
        </>
    );
}
