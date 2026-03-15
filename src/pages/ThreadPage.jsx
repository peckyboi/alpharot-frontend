import { useState, useEffect } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { ArrowLeft, Heart, Trash2, Pencil, X, Check, MessageCircle, Reply, Flag } from 'lucide-react';
import {
    getThread,
    getThreadPosts,
    addPost,
    editPost,
    deletePost,
    likePost,
    likeThread,
    editThread,
    deleteThread,
    flagPost,
    flagThread,
} from '../services/forumService';
import { auth } from '../config/firebase';

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const year = String(d.getFullYear()).slice(2);
    const hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    return `${month}-${day}-${year}, ${h}:${minutes}${ampm}`;
}

function Avatar({ url, username, size = 10 }) {
    const letter = username?.charAt(0)?.toUpperCase() || '?';
    if (url) {
        return (
            <img
                src={url}
                alt={username}
                className={`w-${size} h-${size} rounded-full object-cover shrink-0`}
                onError={(e) => { e.target.style.display = 'none'; }}
            />
        );
    }
    return (
        <div className={`w-${size} h-${size} rounded-full bg-purple-300/20 flex items-center justify-center shrink-0 text-purple-200 font-semibold text-sm`}>
            {letter}
        </div>
    );
}

function FlagModal({ postInfo, type = 'post', onClose, onSubmit }) {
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
            setError(err.message || `Failed to flag ${type}.`);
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
                        <h2 className="text-foreground font-semibold text-sm">Flag {type} for moderation</h2>
                    </div>
                    <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {postInfo?.content && (
                    <div className="mb-4 px-3 py-2 bg-dark-sidebar rounded-lg border-l-2 border-orange-400/40">
                        <p className="text-xs text-muted-foreground font-medium mb-0.5">{postInfo.authorName}</p>
                        <p className="text-xs text-muted-foreground line-clamp-3">{postInfo.content}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <label className="block text-xs text-muted-foreground mb-1.5">Reason <span className="text-muted-foreground/60">(optional)</span></label>
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={`Describe why this ${type} should be reviewed...`}
                        rows={3}
                        autoFocus
                        className="w-full bg-dark-sidebar border border-dark-border rounded-lg px-3 py-2 text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-orange-400/60 transition resize-none"
                    />
                    {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
                    <div className="flex justify-end gap-2 mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-1.5 rounded-lg bg-dark-sidebar text-muted-foreground hover:text-foreground text-sm transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-4 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-foreground text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
                        >
                            {submitting ? 'Submitting...' : 'Submit Flag'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function ReplyCard({ reply, threadId, currentUserId, onUpdated, onDeleted, onFlag, isFlagged }) {
    const [editing, setEditing] = useState(false);
    const [editContent, setEditContent] = useState(reply.content || '');
    const [likeCount, setLikeCount] = useState(reply.likeCount ?? reply.likes ?? 0);
    const [liked, setLiked] = useState(reply.liked ?? reply.likedByCurrentUser ?? false);
    const [loading, setLoading] = useState(false);

    const replyId = reply.id || reply.postId;
    const authorId = reply.authorId || reply.userId;
    const isOwner = currentUserId && authorId && currentUserId === authorId;
    const username = reply.authorName || reply.authorUsername || reply.author || reply.username || 'Unknown';
    const avatarUrl = reply.authorAvatarUrl || reply.authorProfilePicture || reply.authorAvatar || reply.profilePictureUrl;

    const handleLike = async () => {
        if (!currentUserId) return;
        try {
            await likePost(threadId, replyId);
            setLikeCount(prevCount => prevCount + (liked ? -1 : 1));
            setLiked((prev) => !prev);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSaveEdit = async () => {
        setLoading(true);
        try {
            const updated = await editPost(threadId, replyId, { content: editContent });
            onUpdated({ ...reply, ...updated, content: editContent });
            setEditing(false);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Delete this reply?')) return;
        try {
            await deletePost(threadId, replyId);
            onDeleted(replyId);
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="flex gap-3 pl-14 pr-5 py-3 border-t border-dark-border bg-dark-sidebar/30">
            <Avatar url={avatarUrl} username={username} size={8} />
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground text-xs">{username}</span>
                        <span className="text-muted-foreground text-xs">{formatDate(reply.createdAt || reply.timestamp)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        {isOwner && !editing && (
                            <>
                                <button onClick={() => setEditing(true)} className="text-muted-foreground hover:text-foreground transition cursor-pointer" title="Edit">
                                    <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={handleDelete} className="text-muted-foreground hover:text-red-400 transition cursor-pointer" title="Delete">
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </>
                        )}
                        {editing && (
                            <>
                                <button onClick={handleSaveEdit} disabled={loading} className="text-cyan-accent hover:brightness-110 transition cursor-pointer" title="Save">
                                    <Check className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => { setEditing(false); setEditContent(reply.content || ''); }} className="text-muted-foreground hover:text-foreground transition cursor-pointer" title="Cancel">
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {editing ? (
                    <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        rows={2}
                        className="w-full bg-dark-sidebar border border-dark-border rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none focus:border-cyan-accent transition resize-none"
                    />
                ) : (
                    <p className="text-muted-foreground text-sm whitespace-pre-wrap break-words">{reply.content}</p>
                )}

                <div className="flex items-center gap-3 mt-2">
                    <button
                        onClick={handleLike}
                        disabled={!currentUserId}
                        className={`flex items-center gap-1 text-xs transition cursor-pointer disabled:cursor-default ${liked ? 'text-red-400' : 'text-muted-foreground hover:text-red-400'}`}
                    >
                        <Heart className={`w-3 h-3 ${liked ? 'fill-red-400' : ''}`} />
                        <span>{likeCount}</span>
                    </button>

                    {currentUserId && !isOwner && !editing && (
                        isFlagged ? (
                            <span className="flex items-center gap-1 text-xs text-orange-400/70 ml-auto">
                                <Flag className="w-3 h-3 fill-orange-400/70" />
                                Flagged
                            </span>
                        ) : (
                            <button
                                onClick={onFlag}
                                className="text-muted-foreground hover:text-orange-400 transition cursor-pointer ml-auto"
                                title="Flag for moderation"
                            >
                                <Flag className="w-3 h-3" />
                            </button>
                        )
                    )}
                </div>
            </div>
        </div>
    );
}

function PostCard({
    post, replies = [], threadId, currentUserId, user,
    onUpdated, onDeleted, onFlag, isFlagged,
    onReplyUpdated, onReplyDeleted, onReplyFlag, flaggedPostIds,
    isReplyFormOpen, onToggleReply, onSubmitReply,
}) {
    const [editing, setEditing] = useState(false);
    const [editContent, setEditContent] = useState(post.content || '');
    const [likeCount, setLikeCount] = useState(post.likeCount ?? post.likes ?? 0);
    const [liked, setLiked] = useState(post.liked ?? post.likedByCurrentUser ?? false);
    const [loading, setLoading] = useState(false);

    const [inlineReply, setInlineReply] = useState('');
    const [submittingReply, setSubmittingReply] = useState(false);

    const postId = post.id || post.postId;
    const authorId = post.authorId || post.userId;
    const isOwner = currentUserId && authorId && currentUserId === authorId;
    const username = post.authorName || post.authorUsername || post.author || post.username || 'Unknown';
    const avatarUrl = post.authorAvatarUrl || post.authorProfilePicture || post.authorAvatar || post.profilePictureUrl;

    const handleLike = async () => {
        if (!currentUserId) return;
        try {
            await likePost(threadId, postId);
            setLikeCount(prevCount => prevCount + (liked ? -1 : 1));
            setLiked((prev) => !prev);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSaveEdit = async () => {
        setLoading(true);
        try {
            const updated = await editPost(threadId, postId, { content: editContent });
            onUpdated({ ...post, ...updated, content: editContent });
            setEditing(false);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Delete this post?')) return;
        try {
            await deletePost(threadId, postId);
            onDeleted(postId);
        } catch (err) {
            console.error(err);
        }
    };

    const handleInlineReplySubmit = async (e) => {
        e.preventDefault();
        if (!inlineReply.trim()) return;
        setSubmittingReply(true);
        try {
            await onSubmitReply(inlineReply.trim());
            setInlineReply('');
        } catch (err) {
            console.error(err);
        } finally {
            setSubmittingReply(false);
        }
    };

    return (
        <div className="bg-dark-hover rounded-xl border border-dark-border overflow-hidden">
            <div className="flex gap-4 p-5">
                <Avatar url={avatarUrl} username={username} />
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground text-sm">{username}</span>
                            <span className="text-muted-foreground text-xs">{formatDate(post.createdAt || post.timestamp)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            {isOwner && !editing && (
                                <>
                                    <button onClick={() => setEditing(true)} className="text-muted-foreground hover:text-foreground transition cursor-pointer" title="Edit">
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                    <button onClick={handleDelete} className="text-muted-foreground hover:text-red-400 transition cursor-pointer" title="Delete">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </>
                            )}
                            {editing && (
                                <>
                                    <button onClick={handleSaveEdit} disabled={loading} className="text-cyan-accent hover:brightness-110 transition cursor-pointer" title="Save">
                                        <Check className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => { setEditing(false); setEditContent(post.content || ''); }} className="text-muted-foreground hover:text-foreground transition cursor-pointer" title="Cancel">
                                        <X className="w-4 h-4" />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {editing ? (
                        <textarea
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            rows={3}
                            className="w-full bg-dark-sidebar border border-dark-border rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none focus:border-cyan-accent transition resize-none"
                        />
                    ) : (
                        <p className="text-muted-foreground text-sm whitespace-pre-wrap break-words">{post.content}</p>
                    )}

                    <div className="flex items-center gap-3 mt-3">
                        <button
                            onClick={handleLike}
                            disabled={!currentUserId}
                            className={`flex items-center gap-1 text-xs transition cursor-pointer disabled:cursor-default ${liked ? 'text-red-400' : 'text-muted-foreground hover:text-red-400'}`}
                        >
                            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-red-400' : ''}`} />
                            <span>{likeCount}</span>
                        </button>

                        {user && !editing && (
                            <button
                                onClick={onToggleReply}
                                className={`flex items-center gap-1 text-xs transition cursor-pointer ${isReplyFormOpen ? 'text-cyan-accent' : 'text-muted-foreground hover:text-cyan-accent'}`}
                            >
                                <Reply className="w-3.5 h-3.5" />
                                <span>{isReplyFormOpen ? 'Cancel' : 'Reply'}</span>
                            </button>
                        )}

                        {currentUserId && !isOwner && !editing && (
                            isFlagged ? (
                                <span className="flex items-center gap-1 text-xs text-orange-400/70 ml-auto">
                                    <Flag className="w-3.5 h-3.5 fill-orange-400/70" />
                                    Flagged
                                </span>
                            ) : (
                                <button
                                    onClick={onFlag}
                                    className="text-muted-foreground hover:text-orange-400 transition cursor-pointer ml-auto"
                                    title="Flag for moderation"
                                >
                                    <Flag className="w-3.5 h-3.5" />
                                </button>
                            )
                        )}
                    </div>
                </div>
            </div>

            {replies.map((reply) => {
                const replyId = reply.id || reply.postId;
                return (
                    <ReplyCard
                        key={replyId}
                        reply={reply}
                        threadId={threadId}
                        currentUserId={currentUserId}
                        onUpdated={onReplyUpdated}
                        onDeleted={onReplyDeleted}
                        onFlag={() => onReplyFlag(reply)}
                        isFlagged={flaggedPostIds.has(replyId)}
                    />
                );
            })}

            {isReplyFormOpen && user && (
                <form onSubmit={handleInlineReplySubmit} className="border-t border-dark-border px-5 py-4 bg-dark-sidebar/30">
                    <textarea
                        value={inlineReply}
                        onChange={(e) => setInlineReply(e.target.value)}
                        placeholder={`Reply to ${username}...`}
                        rows={2}
                        autoFocus
                        className="w-full bg-dark-sidebar border border-dark-border rounded-lg px-3 py-2 text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-cyan-accent transition resize-none"
                    />
                    <div className="flex justify-end gap-2 mt-2">
                        <button
                            type="button"
                            onClick={onToggleReply}
                            className="px-3 py-1.5 rounded-lg bg-dark-sidebar text-muted-foreground hover:text-foreground text-sm transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submittingReply || !inlineReply.trim()}
                            className="px-4 py-1.5 rounded-lg bg-cyan-accent text-foreground font-bold text-sm hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
                        >
                            {submittingReply ? 'Posting...' : 'Reply'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}

export default function ThreadPage() {
    const { categoryId, threadId } = useParams();
    const { user } = useOutletContext();
    const navigate = useNavigate();

    const [thread, setThread] = useState(null);
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [replyContent, setReplyContent] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [replyingToPostId, setReplyingToPostId] = useState(null);

    const [flaggingPost, setFlaggingPost] = useState(null);
    const [flaggedPostIds, setFlaggedPostIds] = useState(new Set());

    const [flaggingThread, setFlaggingThread] = useState(false);
    const [threadFlagged, setThreadFlagged] = useState(false);

    const [threadLiked, setThreadLiked] = useState(false);
    const [threadLikes, setThreadLikes] = useState(0);

    const [editingThread, setEditingThread] = useState(false);
    const [editTitle, setEditTitle] = useState('');
    const [editThreadContent, setEditThreadContent] = useState('');

    const currentUserId = auth.currentUser?.uid;

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setError('');
            try {
                const [threadData, postsData] = await Promise.all([
                    getThread(threadId),
                    getThreadPosts(threadId),
                ]);
                setThread(threadData);
                setThreadLikes(threadData.likeCount ?? threadData.likes ?? 0);
                setThreadLiked(threadData.liked ?? threadData.likedByCurrentUser ?? false);
                setThreadFlagged(threadData.flagged ?? false);

                setEditTitle(threadData.title || '');
                setEditThreadContent(threadData.content || '');

                const fetchedPosts = Array.isArray(postsData) ? postsData : (postsData.posts || postsData.content || []);
                setPosts(fetchedPosts);

                const initialFlaggedIds = new Set();
                fetchedPosts.forEach(post => {
                    if (post.flagged) { // <--- Changed from post.isFlagged!
                        initialFlaggedIds.add(post.id || post.postId);
                    }
                });
                setFlaggedPostIds(initialFlaggedIds);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [threadId, user]);

    const handleReply = async (e) => {
        e.preventDefault();
        if (!replyContent.trim()) return;
        setSubmitting(true);
        try {
            const newPost = await addPost(threadId, { content: replyContent.trim() });
            setPosts((prev) => [...prev, newPost]);
            setReplyContent('');
        } catch (err) {
            console.error(err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmitReply = async (postId, post, content) => {
        const username = post.authorName || post.authorUsername || post.author || post.username || 'Unknown';
        const newPost = await addPost(threadId, {
            content,
            replyToPostId: postId,
            replyToUsername: username,
            replyToContent: post.content,
        });
        setPosts((prev) => [...prev, newPost]);
        setReplyingToPostId(null);
    };

    const handleToggleReply = (postId) => {
        setReplyingToPostId((prev) => (prev === postId ? null : postId));
    };

    const handleFlagPost = (post) => {
        const postId = post.id || post.postId;
        const authorName = post.authorName || post.authorUsername || post.author || post.username || 'Unknown';
        setFlaggingPost({ postId, content: post.content, authorName });
    };

    const handleSubmitFlag = async (reason) => {
        const { postId } = flaggingPost;
        await flagPost(threadId, postId, reason);
        setFlaggedPostIds((prev) => new Set([...prev, postId]));
        setFlaggingPost(null);
    };

    const handleSubmitThreadFlag = async (reason) => {
        await flagThread(threadId, reason);
        setThreadFlagged(true);
        setFlaggingThread(false);
    };

    const handleLikeThread = async () => {
        if (!user) return;
        try {
            await likeThread(threadId);
            // Safely do the math using the previous state!
            setThreadLikes(prev => prev + (threadLiked ? -1 : 1));
            setThreadLiked((prev) => !prev);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSaveThreadEdit = async () => {
        try {
            const updated = await editThread(threadId, { title: editTitle, content: editThreadContent });
            setThread((prev) => ({ ...prev, ...updated, title: editTitle, content: editThreadContent }));
            setEditingThread(false);
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteThread = async () => {
        if (!confirm('Delete this thread and all its posts?')) return;
        try {
            await deleteThread(threadId);
            navigate(categoryId ? `/forum/${categoryId}` : '/forum');
        } catch (err) {
            console.error(err);
        }
    };

    const isThreadOwner = thread && currentUserId && (thread.authorId || thread.userId) === currentUserId;

    if (loading) return <main className="flex-1 overflow-y-auto p-8 text-center text-muted-foreground">Loading...</main>;
    if (error) return <main className="flex-1 overflow-y-auto p-8 text-center text-red-400">{error}</main>;
    if (!thread) return null;

    const topLevel = posts.filter((p) => !p.replyToPostId);
    const repliesMap = {};
    posts.forEach((p) => {
        if (p.replyToPostId) {
            if (!repliesMap[p.replyToPostId]) repliesMap[p.replyToPostId] = [];
            repliesMap[p.replyToPostId].push(p);
        }
    });

    const handleUpdated = (updated) =>
        setPosts((prev) =>
            prev.map((p) => (p.id || p.postId) === (updated.id || updated.postId) ? updated : p)
        );
    const handleDeleted = (deletedId) =>
        setPosts((prev) => prev.filter((p) => (p.id || p.postId) !== deletedId));

    return (
        <>
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-3xl mx-auto">
                {/* Back button */}
                <button
                    onClick={() => navigate(categoryId ? `/forum/${categoryId}` : '/forum')}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition mb-6 cursor-pointer text-sm"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to threads
                </button>

                {/* Thread header */}
                <div className="bg-dark-hover rounded-xl border border-dark-border p-6 mb-6">
                    {editingThread ? (
                        <div className="flex flex-col gap-3">
                            <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="bg-dark-sidebar border border-dark-border rounded-lg px-4 py-2 text-foreground text-xl font-bold focus:outline-none focus:border-cyan-accent transition"
                            />
                            <textarea
                                value={editThreadContent}
                                onChange={(e) => setEditThreadContent(e.target.value)}
                                rows={3}
                                className="bg-dark-sidebar border border-dark-border rounded-lg px-4 py-2 text-foreground text-sm focus:outline-none focus:border-cyan-accent transition resize-none"
                            />
                            <div className="flex gap-2">
                                <button
                                    onClick={handleSaveThreadEdit}
                                    className="px-4 py-1.5 rounded-lg bg-cyan-accent text-foreground text-sm font-bold hover:brightness-110 transition cursor-pointer"
                                >
                                    Save
                                </button>
                                <button
                                    onClick={() => setEditingThread(false)}
                                    className="px-4 py-1.5 rounded-lg bg-dark-sidebar text-muted-foreground hover:text-foreground transition text-sm cursor-pointer"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-start justify-between gap-4 mb-3">
                                <h1 className="text-2xl font-bold text-foreground">{thread.title}</h1>

                                <div className="flex items-center gap-2 shrink-0">
                                    {isThreadOwner && (
                                        <>
                                            <button
                                                onClick={() => setEditingThread(true)}
                                                className="text-muted-foreground hover:text-foreground transition cursor-pointer"
                                                title="Edit thread"
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={handleDeleteThread}
                                                className="text-muted-foreground hover:text-red-400 transition cursor-pointer"
                                                title="Delete thread"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                                <span>by {thread.authorName || thread.authorUsername || thread.author || 'Unknown'}</span>
                                <span>·</span>
                                <span>{formatDate(thread.createdAt || thread.timestamp)}</span>
                            </div>

                            {thread.content && (
                                <p className="text-muted-foreground text-sm whitespace-pre-wrap mb-4">{thread.content}</p>
                            )}

                            <div className="flex items-center gap-4">
                                <button
                                    onClick={handleLikeThread}
                                    disabled={!user}
                                    className={`flex items-center gap-1.5 text-sm transition cursor-pointer disabled:cursor-default ${threadLiked ? 'text-red-400' : 'text-muted-foreground hover:text-red-400'}`}
                                >
                                    <Heart className={`w-4 h-4 ${threadLiked ? 'fill-red-400' : ''}`} />
                                    <span>{threadLikes}</span>
                                </button>
                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                    <MessageCircle className="w-4 h-4" />
                                    <span>{posts.length} replies</span>
                                </div>
                                {user && !isThreadOwner && (
                                    threadFlagged ? (
                                        <span className="flex items-center gap-1 text-sm text-orange-400/70 ml-auto">
                                            <Flag className="w-4 h-4 fill-orange-400/70" />
                                            Flagged
                                        </span>
                                    ) : (
                                        <button
                                            onClick={() => setFlaggingThread(true)}
                                            className="text-muted-foreground hover:text-orange-400 transition cursor-pointer ml-auto"
                                            title="Flag thread for moderation"
                                        >
                                            <Flag className="w-4 h-4" />
                                        </button>
                                    )
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Posts */}
                <div className="flex flex-col gap-3 mb-6">
                    {topLevel.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">No replies yet. Be the first to reply!</p>
                    ) : (
                        topLevel.map((post) => {
                            const postId = post.id || post.postId;
                            return (
                                <PostCard
                                    key={postId}
                                    post={post}
                                    replies={repliesMap[postId] || []}
                                    threadId={threadId}
                                    currentUserId={currentUserId}
                                    user={user}
                                    onUpdated={handleUpdated}
                                    onDeleted={handleDeleted}
                                    onFlag={user ? () => handleFlagPost(post) : undefined}
                                    isFlagged={flaggedPostIds.has(postId)}
                                    onReplyUpdated={handleUpdated}
                                    onReplyDeleted={handleDeleted}
                                    onReplyFlag={handleFlagPost}
                                    flaggedPostIds={flaggedPostIds}
                                    isReplyFormOpen={replyingToPostId === postId}
                                    onToggleReply={() => handleToggleReply(postId)}
                                    onSubmitReply={(content) => handleSubmitReply(postId, post, content)}
                                />
                            );
                        })
                    )}
                </div>

                {user ? (
                    <form onSubmit={handleReply} className="bg-dark-hover rounded-xl border border-dark-border p-5">
                        <h3 className="text-sm font-semibold text-foreground mb-3">Leave a reply</h3>
                        <textarea
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            placeholder="Write your reply..."
                            rows={3}
                            className="w-full bg-dark-sidebar border border-dark-border rounded-lg px-4 py-2.5 text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-cyan-accent transition resize-none"
                        />
                        <div className="flex justify-end mt-3">
                            <button
                                type="submit"
                                disabled={submitting || !replyContent.trim()}
                                className="px-5 py-2 rounded-lg bg-cyan-accent text-foreground font-bold text-sm hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
                            >
                                {submitting ? 'Posting...' : 'Post Reply'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="text-center py-6 text-muted-foreground text-sm">
                        <button
                            onClick={() => navigate('/auth')}
                            className="text-cyan-accent hover:underline cursor-pointer"
                        >
                            Log in
                        </button>{' '}
                        to join the conversation.
                    </div>
                )}
            </div>
        </main>

        {flaggingPost && (
            <FlagModal
                postInfo={flaggingPost}
                type="post"
                onClose={() => setFlaggingPost(null)}
                onSubmit={handleSubmitFlag}
            />
        )}
        {flaggingThread && (
            <FlagModal
                postInfo={{ content: thread?.content || thread?.title, authorName: thread?.authorName || thread?.authorUsername || thread?.author || 'Unknown' }}
                type="thread"
                onClose={() => setFlaggingThread(false)}
                onSubmit={handleSubmitThreadFlag}
            />
        )}
        </>
    );
}
