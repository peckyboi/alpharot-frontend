import { useState, useEffect } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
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
import { Avatar } from '@/components/retroui/Avatar';
import { Button } from '@/components/retroui/Button';
import { Card } from '@/components/retroui/Card';
import { Dialog } from '@/components/retroui/Dialog';
import { Input } from '@/components/retroui/Input';
import { Text } from '@/components/retroui/Text';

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

function UserAvatar({ url, username, size = 'md' }) {
    const letter = username?.charAt(0)?.toUpperCase() || '?';
    const sizeClass = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
    return (
        <Avatar className={`${sizeClass} shrink-0`}>
            {url && <Avatar.Image src={url} alt={username} />}
            <Avatar.Fallback className="text-sm font-semibold">{letter}</Avatar.Fallback>
        </Avatar>
    );
}

function FlagModal({ postInfo, type = 'post', open, onClose, onSubmit }) {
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
            setError(err.message || `Failed to flag ${type}.`);
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
            <Dialog.Content size="sm">
                <Dialog.Header>
                    <div className="flex items-center gap-2">
                        <Flag className="w-4 h-4" />
                        <span className="font-semibold text-sm">Flag {type} for moderation</span>
                    </div>
                </Dialog.Header>

                <div className="p-4 flex flex-col gap-3">
                    {postInfo?.content && (
                        <div className="px-3 py-2 bg-muted rounded border-l-2 border-orange-400/40">
                            <p className="text-xs text-muted-foreground font-medium mb-0.5">{postInfo.authorName}</p>
                            <p className="text-xs text-muted-foreground line-clamp-3">{postInfo.content}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                        <div>
                            <label className="block text-xs text-muted-foreground mb-1.5">
                                Reason <span className="text-muted-foreground/60">(optional)</span>
                            </label>
                            <textarea
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder={`Describe why this ${type} should be reviewed...`}
                                rows={3}
                                autoFocus
                                className="w-full rounded border-2 px-3 py-2 text-sm bg-background focus:outline-none resize-none"
                            />
                        </div>
                        {error && <p className="text-red-400 text-xs">{error}</p>}
                        <Dialog.Footer>
                            <Button type="button" variant="outline" size="sm" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" size="sm" disabled={submitting}>
                                {submitting ? 'Submitting...' : 'Submit Flag'}
                            </Button>
                        </Dialog.Footer>
                    </form>
                </div>
            </Dialog.Content>
        </Dialog>
    );
}

function ReplyCard({ reply, threadId, currentUserId, onUpdated, onFlag, isFlagged, onRequestDelete }) {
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
            setLikeCount(prev => prev + (liked ? -1 : 1));
            setLiked(prev => !prev);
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

    const handleDeleteClick = () => {
        onRequestDelete(replyId);
    };

    return (
        <div className="flex gap-3 pl-14 pr-5 py-3 border-t border-border bg-muted/20">
            <UserAvatar url={avatarUrl} username={username} size="sm" />
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground text-xs">{username}</span>
                        <span className="text-muted-foreground text-xs">{formatDate(reply.createdAt || reply.timestamp)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                        {isOwner && !editing && (
                            <>
                                <Button variant="ghost" size="icon" onClick={() => setEditing(true)} title="Edit" className="w-6 h-6 p-0 justify-center">
                                    <Pencil className="w-3.5 h-3.5" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={handleDeleteClick} title="Delete" className="w-6 h-6 p-0 justify-center hover:text-red-400">
                                    <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                            </>
                        )}
                        {editing && (
                            <>
                                <Button variant="ghost" size="icon" onClick={handleSaveEdit} disabled={loading} title="Save" className="w-6 h-6 p-0 justify-center">
                                    <Check className="w-3.5 h-3.5" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => { setEditing(false); setEditContent(reply.content || ''); }} title="Cancel" className="w-6 h-6 p-0 justify-center">
                                    <X className="w-3.5 h-3.5" />
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                {editing ? (
                    <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        rows={2}
                        className="w-full rounded border-2 px-3 py-2 text-sm bg-background focus:outline-none resize-none"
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
    onUpdated, onFlag, isFlagged,
    onReplyUpdated, onReplyFlag, flaggedPostIds,
    isReplyFormOpen, onToggleReply, onSubmitReply,
    onRequestDelete, onRequestDeleteReply,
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
            setLikeCount(prev => prev + (liked ? -1 : 1));
            setLiked(prev => !prev);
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

    const handleDeleteClick = () => {
        onRequestDelete(postId);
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
        <Card className="w-full rounded-xl overflow-hidden shadow-none">
            <Card.Content className="flex gap-4 p-5">
                <UserAvatar url={avatarUrl} username={username} />
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground text-sm">{username}</span>
                            <span className="text-muted-foreground text-xs">{formatDate(post.createdAt || post.timestamp)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            {isOwner && !editing && (
                                <>
                                    <Button variant="ghost" size="icon" onClick={() => setEditing(true)} title="Edit" className="w-7 h-7 p-0 justify-center">
                                        <Pencil className="w-4 h-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={handleDeleteClick} title="Delete" className="w-7 h-7 p-0 justify-center hover:text-red-400">
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </>
                            )}
                            {editing && (
                                <>
                                    <Button variant="ghost" size="icon" onClick={handleSaveEdit} disabled={loading} title="Save" className="w-7 h-7 p-0 justify-center">
                                        <Check className="w-4 h-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => { setEditing(false); setEditContent(post.content || ''); }} title="Cancel" className="w-7 h-7 p-0 justify-center">
                                        <X className="w-4 h-4" />
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>

                    {editing ? (
                        <textarea
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            rows={3}
                            className="w-full rounded border-2 px-3 py-2 text-sm bg-background focus:outline-none resize-none"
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
                                className={`flex items-center gap-1 text-xs transition cursor-pointer ${isReplyFormOpen ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}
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
            </Card.Content>

            {replies.map((reply) => {
                const replyId = reply.id || reply.postId;
                return (
                    <ReplyCard
                        key={replyId}
                        reply={reply}
                        threadId={threadId}
                        currentUserId={currentUserId}
                        onUpdated={onReplyUpdated}
                        onRequestDelete={onRequestDeleteReply}
                        onFlag={() => onReplyFlag(reply)}
                        isFlagged={flaggedPostIds.has(replyId)}
                    />
                );
            })}

            {isReplyFormOpen && user && (
                <form onSubmit={handleInlineReplySubmit} className="border-t-2 border-border px-5 py-4 bg-muted/20">
                    <textarea
                        value={inlineReply}
                        onChange={(e) => setInlineReply(e.target.value)}
                        placeholder={`Reply to ${username}...`}
                        rows={2}
                        autoFocus
                        className="w-full rounded border-2 px-3 py-2 text-sm bg-background placeholder-muted-foreground focus:outline-none resize-none"
                    />
                    <div className="flex justify-end gap-2 mt-2">
                        <Button type="button" variant="outline" size="sm" onClick={onToggleReply}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={submittingReply || !inlineReply.trim()}>
                            {submittingReply ? 'Posting...' : 'Reply'}
                        </Button>
                    </div>
                </form>
            )}
        </Card>
    );
}

export default function ThreadPage() {
    const { categoryId, threadId } = useParams();
    const { user } = useOutletContext();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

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
    const [currentPage, setCurrentPage] = useState(0);
    const pageSize = 5;
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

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
                    if (post.flagged) initialFlaggedIds.add(post.id || post.postId);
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

    useEffect(() => {
        setCurrentPage(0);
    }, [threadId]);

    const handleReply = async (e) => {
        e.preventDefault();
        if (!replyContent.trim()) return;
        setSubmitting(true);
        try {
            const newPost = await addPost(threadId, { content: replyContent.trim() });
            setPosts(prev => [...prev, newPost]);
            setReplyContent('');
            toast.success('Comment posted!');
            await queryClient.invalidateQueries({ queryKey: ['forum', 'threads'] });
        } catch (err) {
            console.error(err);
            toast.error('Failed to post comment.', { description: err.message });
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
        setPosts(prev => [...prev, newPost]);
        setReplyingToPostId(null);
        toast.success('Comment posted!');
        await queryClient.invalidateQueries({ queryKey: ['forum', 'threads'] });
    };

    const handleToggleReply = (postId) => {
        setReplyingToPostId(prev => prev === postId ? null : postId);
    };

    const handleFlagPost = (post) => {
        const postId = post.id || post.postId;
        const authorName = post.authorName || post.authorUsername || post.author || post.username || 'Unknown';
        setFlaggingPost({ postId, content: post.content, authorName });
    };

    const handleSubmitFlag = async (reason) => {
        const { postId } = flaggingPost;
        await flagPost(threadId, postId, reason);
        setFlaggedPostIds(prev => new Set([...prev, postId]));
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
            setThreadLikes(prev => prev + (threadLiked ? -1 : 1));
            setThreadLiked(prev => !prev);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSaveThreadEdit = async () => {
        try {
            const updated = await editThread(threadId, { title: editTitle, content: editThreadContent });
            setThread(prev => ({ ...prev, ...updated, title: editTitle, content: editThreadContent }));
            setEditingThread(false);
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteThread = () => {
        setDeleteTarget({ type: 'thread' });
    };

    const handleRequestDeletePost = (postId) => {
        setDeleteTarget({ type: 'post', postId });
    };

    const handleRequestDeleteReply = (postId) => {
        setDeleteTarget({ type: 'reply', postId });
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        try {
            if (deleteTarget.type === 'thread') {
                await deleteThread(threadId);
                await queryClient.invalidateQueries({ queryKey: ['forum', 'threads'] });
                setDeleteTarget(null);
                toast.success('Thread deleted successfully.');
                navigate(categoryId ? `/forum/${categoryId}` : '/forum');
                return;
            }

            if (deleteTarget.postId) {
                await deletePost(threadId, deleteTarget.postId);
                setPosts(prev => prev.filter(p => (p.id || p.postId) !== deleteTarget.postId));
                await queryClient.invalidateQueries({ queryKey: ['forum', 'threads'] });
                toast.success('Comment deleted successfully.');
            }
            setDeleteTarget(null);
        } catch (err) {
            console.error(err);
            toast.error('Failed to delete.', { description: err.message });
        } finally {
            setDeleteLoading(false);
        }
    };

    const topLevel = posts.filter(p => !p.replyToPostId);
    const totalPages = Math.ceil(topLevel.length / pageSize);

    useEffect(() => {
        if (currentPage > totalPages - 1) {
            setCurrentPage(Math.max(totalPages - 1, 0));
        }
    }, [currentPage, totalPages]);

    const isThreadOwner = thread && currentUserId && (thread.authorId || thread.userId) === currentUserId;

    if (loading) return <main className="flex-1 overflow-y-auto p-8 text-center text-muted-foreground">Loading...</main>;
    if (error) return <main className="flex-1 overflow-y-auto p-8 text-center text-red-400">{error}</main>;
    if (!thread) return null;

    const paginatedTopLevel = topLevel.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

    const renderPagination = () => {
        const maxVisiblePages = 5;
        let startPage = Math.max(0, currentPage - 2);
        let endPage = Math.min(totalPages - 1, startPage + maxVisiblePages - 1);
        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(0, endPage - maxVisiblePages + 1);
        }

        const pages = [];
        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <Button
                    key={i}
                    variant={i === currentPage ? 'default' : 'outline'}
                    onClick={() => setCurrentPage(i)}
                    className="w-10 h-10 p-0 justify-center"
                >
                    {i + 1}
                </Button>
            );
        }
        return pages;
    };

    const repliesMap = {};
    posts.forEach(p => {
        if (p.replyToPostId) {
            if (!repliesMap[p.replyToPostId]) repliesMap[p.replyToPostId] = [];
            repliesMap[p.replyToPostId].push(p);
        }
    });

    const handleUpdated = (updated) =>
        setPosts(prev => prev.map(p => (p.id || p.postId) === (updated.id || updated.postId) ? updated : p));

    return (
        <>
            <main className="flex-1 overflow-y-auto p-8">
                <div className="max-w-3xl mx-auto">
                    {/* Back button */}
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                            await queryClient.invalidateQueries({ queryKey: ['forum', 'threads'] });
                            navigate(categoryId ? `/forum/${categoryId}` : '/forum');
                        }}
                        className="mb-6 gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to threads
                    </Button>

                    {/* Thread header */}
                    <Card className="w-full rounded-xl shadow-none mb-6">
                        <Card.Content className="p-6">
                            {editingThread ? (
                                <div className="flex flex-col gap-3">
                                    <Input
                                        value={editTitle}
                                        onChange={(e) => setEditTitle(e.target.value)}
                                        className="text-xl font-bold"
                                    />
                                    <textarea
                                        value={editThreadContent}
                                        onChange={(e) => setEditThreadContent(e.target.value)}
                                        rows={3}
                                        className="w-full rounded border-2 px-4 py-2 text-sm bg-background focus:outline-none resize-none"
                                    />
                                    <div className="flex gap-2">
                                        <Button size="sm" onClick={handleSaveThreadEdit}>Save</Button>
                                        <Button size="sm" variant="outline" onClick={() => setEditingThread(false)}>Cancel</Button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="flex items-start justify-between gap-4 mb-3">
                                        <Text as="h2" className="text-foreground">{thread.title}</Text>
                                        {isThreadOwner && (
                                            <div className="flex items-center gap-1 shrink-0">
                                                <Button variant="ghost" size="icon" onClick={() => setEditingThread(true)} title="Edit thread" className="w-8 h-8 p-0 justify-center">
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" onClick={handleDeleteThread} title="Delete thread" className="w-8 h-8 p-0 justify-center hover:text-red-400">
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        )}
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
                        </Card.Content>
                    </Card>

                    {/* Posts */}
                    <div className="flex flex-col gap-3 mb-6">
                        {topLevel.length === 0 ? (
                            <p className="text-center text-muted-foreground py-8">No replies yet. Be the first to reply!</p>
                        ) : (
                            paginatedTopLevel.map(post => {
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
                                        onFlag={user ? () => handleFlagPost(post) : undefined}
                                        isFlagged={flaggedPostIds.has(postId)}
                                        onReplyUpdated={handleUpdated}
                                        onReplyFlag={handleFlagPost}
                                        flaggedPostIds={flaggedPostIds}
                                        isReplyFormOpen={replyingToPostId === postId}
                                        onToggleReply={() => handleToggleReply(postId)}
                                        onSubmitReply={(content) => handleSubmitReply(postId, post, content)}
                                        onRequestDelete={handleRequestDeletePost}
                                        onRequestDeleteReply={handleRequestDeleteReply}
                                    />
                                );
                            })
                        )}
                    </div>

                    {/* Reply form */}
                    {user ? (
                        <Card className="w-full rounded-xl shadow-none">
                            <Card.Content className="p-5">
                                <Text as="h6" className="mb-3">Leave a reply</Text>
                                <form onSubmit={handleReply} className="flex flex-col gap-3">
                                    <textarea
                                        value={replyContent}
                                        onChange={(e) => setReplyContent(e.target.value)}
                                        placeholder="Write your reply..."
                                        rows={3}
                                        className="w-full rounded border-2 px-4 py-2.5 text-sm bg-background placeholder-muted-foreground focus:outline-none resize-none"
                                    />
                                    <div className="flex justify-end">
                                        <Button type="submit" disabled={submitting || !replyContent.trim()}>
                                            {submitting ? 'Posting...' : 'Post Reply'}
                                        </Button>
                                    </div>
                                </form>
                            </Card.Content>
                        </Card>
                    ) : (
                        <div className="text-center py-6 text-muted-foreground text-sm">
                            <Button variant="link" onClick={() => navigate('/auth')} className="p-0">
                                Log in
                            </Button>{' '}
                            to join the conversation.
                        </div>
                    )}
                </div>
            </main>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex justify-center gap-2 mb-6">
                    <Button
                        variant="outline"
                        onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                        disabled={currentPage === 0}
                    >
                        Previous
                    </Button>
                    {renderPagination()}
                    <Button
                        variant="outline"
                        onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                        disabled={currentPage === totalPages - 1}
                    >
                        Next
                    </Button>
                </div>
            )}

            <FlagModal
                postInfo={flaggingPost}
                type="post"
                open={!!flaggingPost}
                onClose={() => setFlaggingPost(null)}
                onSubmit={handleSubmitFlag}
            />
            <FlagModal
                postInfo={{ content: thread?.content || thread?.title, authorName: thread?.authorName || thread?.authorUsername || thread?.author || 'Unknown' }}
                type="thread"
                open={flaggingThread}
                onClose={() => setFlaggingThread(false)}
                onSubmit={handleSubmitThreadFlag}
            />

            {deleteTarget && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 animate-fade-in">
                    <div className="bg-card border-2 border-black rounded shadow-shadow p-6 max-w-sm w-full text-center">
                        <div className="w-12 h-12 rounded-full bg-destructive/20 border-2 border-destructive flex items-center justify-center mx-auto mb-4">
                            <Trash2 className="w-6 h-6 text-destructive" />
                        </div>
                        <Text as="h4" className="mb-2">
                            {deleteTarget.type === 'thread' ? 'Delete Thread?' : 'Delete Post?'}
                        </Text>
                        <Text as="p" className="text-muted-foreground mb-6 text-sm">
                            {deleteTarget.type === 'thread'
                                ? 'This action cannot be undone. The thread and its posts will be permanently removed.'
                                : 'This action cannot be undone. The post will be permanently removed.'}
                        </Text>
                        <div className="flex gap-4">
                            <Button
                                variant="secondary"
                                className="flex-1 justify-center"
                                onClick={() => setDeleteTarget(null)}
                                disabled={deleteLoading}
                            >
                                Cancel
                            </Button>
                            <Button
                                className="flex-1 justify-center bg-destructive hover:bg-destructive text-destructive-foreground border-destructive"
                                onClick={handleConfirmDelete}
                                disabled={deleteLoading}
                            >
                                {deleteLoading ? 'Deleting...' : 'Yes, Delete'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
